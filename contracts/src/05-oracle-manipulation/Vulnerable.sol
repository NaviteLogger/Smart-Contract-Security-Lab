// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Mock DEX feed
/// @notice Stands in for a Uniswap-V2-style pool reading single-block spot
///         prices off `reserve0 / reserve1`. The `adversarialSwap` writer
///         models the effect of a flash-loan-funded swap on a real DEX:
///         in production the attacker doesn't need privileged access, just
///         enough capital (or a flash loan) to skew the reserves for one tx.
contract MockDexFeed {
    uint256 public reserveA;
    uint256 public reserveB;

    constructor(uint256 a, uint256 b) {
        reserveA = a;
        reserveB = b;
    }

    function spotPrice() external view returns (uint256) {
        return reserveB * 1e18 / reserveA;
    }

    function adversarialSwap(uint256 newReserveA, uint256 newReserveB) external {
        reserveA = newReserveA;
        reserveB = newReserveB;
    }
}

/// @title Oracle Manipulation — Vulnerable
/// @notice Reads single-block spot price from a single DEX feed and uses
///         it directly for redemption pricing. An attacker who can move
///         the DEX's reserves for the duration of a transaction (e.g. via
///         a flash loan) controls the price and drains the treasury.
contract VulnerableValuator {
    MockDexFeed public feed;

    constructor(MockDexFeed f) payable {
        feed = f;
    }

    function redeem(uint256 amountA) external {
        uint256 ethOut = amountA * feed.spotPrice() / 1e18;
        require(address(this).balance >= ethOut, "treasury empty");
        (bool ok,) = msg.sender.call{value: ethOut}("");
        require(ok, "transfer failed");
    }

    receive() external payable {}
}
