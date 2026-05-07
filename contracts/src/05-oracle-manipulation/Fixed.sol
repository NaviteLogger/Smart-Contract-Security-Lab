// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {MockDexFeed} from "./Vulnerable.sol";

/// @title Oracle Manipulation — Fixed
/// @notice Bounds the live spot price against an anchor (e.g. Chainlink
///         feed, TWAP) and rejects redemptions when the deviation is
///         outside a configured tolerance. The valuation now requires
///         the attacker to move *both* the anchor and the DEX in lockstep
///         within a single block — orders of magnitude harder.
contract FixedValuator {
    error PriceDeviation(uint256 spot, uint256 anchor);

    MockDexFeed public feed;
    uint256 public anchorPrice;
    uint256 public maxDeviationBps;

    constructor(MockDexFeed f, uint256 anchor, uint256 maxBps) payable {
        feed = f;
        anchorPrice = anchor;
        maxDeviationBps = maxBps;
    }

    function redeem(uint256 amountA) external {
        uint256 spot = feed.spotPrice();

        uint256 lower = anchorPrice * (10_000 - maxDeviationBps) / 10_000;
        uint256 upper = anchorPrice * (10_000 + maxDeviationBps) / 10_000;
        if (spot < lower || spot > upper) revert PriceDeviation(spot, anchorPrice);

        uint256 ethOut = amountA * spot / 1e18;
        require(address(this).balance >= ethOut, "treasury empty");
        (bool ok,) = msg.sender.call{value: ethOut}("");
        require(ok, "transfer failed");
    }

    receive() external payable {}
}
