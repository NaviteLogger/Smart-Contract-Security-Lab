// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Unchecked Math — Fixed
/// @notice Drop the `unchecked` block; default Solidity 0.8 checked math
///         turns the underflow into a revert.
contract FixedLedger {
    mapping(address => uint256) public balances;

    function deposit() external payable {
        balances[msg.sender] += msg.value;
    }

    function withdraw(uint256 amount) external {
        balances[msg.sender] -= amount;
        (bool ok,) = msg.sender.call{value: amount}("");
        require(ok, "transfer failed");
    }

    receive() external payable {}
}
