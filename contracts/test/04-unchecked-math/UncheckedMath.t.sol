// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {VulnerableLedger} from "../../src/04-unchecked-math/Vulnerable.sol";
import {FixedLedger} from "../../src/04-unchecked-math/Fixed.sol";

contract UncheckedMathTest is Test {
    address internal honest = address(0xA11CE);
    address internal attacker = address(0xBEEF);

    function setUp() public {
        vm.deal(honest, 5 ether);
        vm.deal(attacker, 0);
    }

    function test_VulnerableLedger_UnderflowGivesAttackerHugeBalance() public {
        VulnerableLedger ledger = new VulnerableLedger();

        vm.prank(honest);
        ledger.deposit{value: 5 ether}();

        // Attacker has zero deposited; withdraws 1 wei -> underflow.
        vm.deal(address(ledger), 5 ether);
        vm.prank(attacker);
        ledger.withdraw(1);

        // Solidity's checked subtraction would have reverted; `unchecked`
        // wraps to 2**256 - 1.
        assertEq(ledger.balances(attacker), type(uint256).max);
    }

    function test_FixedLedger_UnderflowReverts() public {
        FixedLedger ledger = new FixedLedger();

        vm.prank(honest);
        ledger.deposit{value: 5 ether}();

        vm.prank(attacker);
        vm.expectRevert();
        ledger.withdraw(1);

        assertEq(address(ledger).balance, 5 ether, "honest funds untouched");
    }

    function testFuzz_FixedLedger_DepositWithdrawRoundTrip(uint96 amount) public {
        vm.assume(amount > 0);
        vm.deal(honest, amount);

        FixedLedger ledger = new FixedLedger();
        vm.startPrank(honest);
        ledger.deposit{value: amount}();
        ledger.withdraw(amount);
        vm.stopPrank();

        assertEq(ledger.balances(honest), 0);
        assertEq(address(ledger).balance, 0);
    }
}
