// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/// @title Signature Replay — Vulnerable
/// @notice The digest is `keccak256(to, amount)` — no nonce, no chainId,
///         no contract address. A signature for `(alice, 1 ether)` can be
///         submitted repeatedly until the contract is empty, and works
///         on any chain or contract that uses the same scheme.
contract VulnerableTokenGift {
    using MessageHashUtils for bytes32;

    address public immutable signer;
    mapping(address => uint256) public claimed;

    constructor(address signer_) payable {
        signer = signer_;
    }

    function claim(address to, uint256 amount, bytes calldata signature) external {
        bytes32 digest = keccak256(abi.encodePacked(to, amount)).toEthSignedMessageHash();
        require(ECDSA.recover(digest, signature) == signer, "bad sig");

        claimed[to] += amount;
        (bool ok,) = to.call{value: amount}("");
        require(ok, "transfer failed");
    }

    receive() external payable {}
}
