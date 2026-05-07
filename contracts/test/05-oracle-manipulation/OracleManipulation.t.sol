// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MockDexFeed, VulnerableValuator} from "../../src/05-oracle-manipulation/Vulnerable.sol";
import {FixedValuator} from "../../src/05-oracle-manipulation/Fixed.sol";

contract OracleManipulationTest is Test {
    address internal attacker = address(0xBEEF);

    function setUp() public {
        vm.deal(attacker, 0);
    }

    function test_VulnerableValuator_PriceManipulationDrainsTreasury() public {
        // Initial fair-market price: 1 A == 1 ETH (reserveB / reserveA == 1e18).
        MockDexFeed feed = new MockDexFeed(1_000 ether, 1_000 ether);
        VulnerableValuator vault = new VulnerableValuator{value: 100 ether}(feed);

        assertEq(feed.spotPrice(), 1e18);

        // Attacker moves reserves: 1 A == 1000 ETH (1000x spike).
        vm.prank(attacker);
        feed.adversarialSwap(1 ether, 1_000 ether);
        assertEq(feed.spotPrice(), 1_000e18);

        vm.prank(attacker);
        vault.redeem(0.1 ether); // worth 100 ETH at the spiked price

        assertEq(address(vault).balance, 0, "treasury drained");
        assertEq(attacker.balance, 100 ether, "attacker walked away with the lot");
    }

    function test_FixedValuator_RejectsManipulatedPrice() public {
        MockDexFeed feed = new MockDexFeed(1_000 ether, 1_000 ether);
        // Anchor = 1e18 (1 A == 1 ETH); allow up to 5% deviation.
        FixedValuator vault = new FixedValuator{value: 100 ether}(feed, 1e18, 500);

        // Same manipulation as in the vulnerable test.
        vm.prank(attacker);
        feed.adversarialSwap(1 ether, 1_000 ether);

        vm.prank(attacker);
        vm.expectRevert(
            abi.encodeWithSelector(FixedValuator.PriceDeviation.selector, 1_000e18, 1e18)
        );
        vault.redeem(0.1 ether);

        assertEq(address(vault).balance, 100 ether, "treasury untouched");
        assertEq(attacker.balance, 0);
    }

    function test_FixedValuator_AllowsSmallMarketMoves() public {
        MockDexFeed feed = new MockDexFeed(1_000 ether, 1_000 ether);
        FixedValuator vault = new FixedValuator{value: 100 ether}(feed, 1e18, 500); // 5%

        // 2% move — within tolerance.
        feed.adversarialSwap(1_000 ether, 1_020 ether);

        address holder = address(0xCAFE);
        vm.prank(holder);
        vault.redeem(1 ether);

        assertEq(holder.balance, 1.02 ether);
    }
}
