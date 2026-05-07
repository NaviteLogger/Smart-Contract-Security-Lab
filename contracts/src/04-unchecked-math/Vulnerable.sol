// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Unchecked Math — Vulnerable
/// @notice Even on Solidity 0.8.x where overflow checks are default, an
///         `unchecked` block can re-introduce a classic 0.7-era bug. Here
///         `withdraw(amount)` lets `balances[msg.sender]` underflow to a
///         huge number, and a follow-up call drains the vault.
contract VulnerableLedger {
    mapping(address => uint256) public balances;

    function deposit() external payable {
        balances[msg.sender] += msg.value;
    }

    function withdraw(uint256 amount) external {
        unchecked {
            balances[msg.sender] -= amount;
        }
        (bool ok,) = msg.sender.call{value: amount}("");
        require(ok, "transfer failed");
    }

    receive() external payable {}
}
