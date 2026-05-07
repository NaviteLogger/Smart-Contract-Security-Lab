// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {VulnerableTreasury} from "../../src/03-access-control/Vulnerable.sol";
import {FixedTreasury} from "../../src/03-access-control/Fixed.sol";

interface IVulnerableTreasury {
    function withdraw(address payable to, uint256 amount) external;
}

contract Phisher {
    IVulnerableTreasury internal treasury;
    address payable internal attacker;

    constructor(IVulnerableTreasury t, address payable a) {
        treasury = t;
        attacker = a;
    }

    function trustMeBro() external {
        treasury.withdraw(attacker, address(treasury).balance);
    }
}

contract AccessControlTest is Test {
    address internal admin = address(0xA11CE);
    address payable internal attacker = payable(address(0xBEEF));
    address payable internal newOwner = payable(address(0xC0FFEE));

    function setUp() public {
        vm.deal(admin, 1 ether);
        vm.deal(attacker, 1 ether);
    }

    function test_VulnerableTreasury_AnyoneCanTakeOver() public {
        VulnerableTreasury t = new VulnerableTreasury{value: 5 ether}(admin);

        vm.prank(attacker);
        t.setAdmin(attacker);
        assertEq(t.admin(), attacker, "missing modifier let attacker overwrite admin");
    }

    function test_VulnerableTreasury_TxOriginPhished() public {
        VulnerableTreasury t = new VulnerableTreasury{value: 5 ether}(admin);
        Phisher phisher = new Phisher(IVulnerableTreasury(address(t)), attacker);

        // Admin (in real life) clicks a malicious dApp button. tx.origin
        // remains admin throughout the call chain, defeating the check.
        vm.prank(admin, admin);
        phisher.trustMeBro();

        assertEq(address(t).balance, 0, "treasury drained via tx.origin phishing");
        assertEq(attacker.balance, 6 ether, "5 ether to attacker + 1 ether starting balance");
    }

    function test_FixedTreasury_OnlyOwnerCanWithdraw() public {
        FixedTreasury t = new FixedTreasury{value: 5 ether}(admin);

        vm.prank(attacker);
        vm.expectRevert();
        t.withdraw(attacker, 5 ether);

        vm.prank(admin);
        t.withdraw(payable(admin), 5 ether);
        assertEq(address(t).balance, 0);
    }

    function test_FixedTreasury_TwoStepOwnershipTransfer() public {
        FixedTreasury t = new FixedTreasury(admin);

        vm.prank(admin);
        t.transferOwnership(newOwner);
        assertEq(t.owner(), admin, "step 1: pending only");

        vm.prank(newOwner);
        t.acceptOwnership();
        assertEq(t.owner(), newOwner, "step 2: accepted");
    }
}
