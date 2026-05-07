// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/// @title Signature Replay — Fixed
/// @notice Digest binds chain id, contract address, and a per-recipient
///         monotonically increasing nonce. The same signature can never be
///         replayed on this contract, on a fork, or on a redeployment.
contract FixedTokenGift {
    using MessageHashUtils for bytes32;

    address public immutable signer;
    mapping(address => uint256) public nonces;
    mapping(address => uint256) public claimed;

    constructor(address signer_) payable {
        signer = signer_;
    }

    function claim(address to, uint256 amount, uint256 nonce, bytes calldata signature) external {
        require(nonce == nonces[to], "bad nonce");

        bytes32 digest = keccak256(
            abi.encodePacked(to, amount, nonce, block.chainid, address(this))
        ).toEthSignedMessageHash();
        require(ECDSA.recover(digest, signature) == signer, "bad sig");

        nonces[to] = nonce + 1;
        claimed[to] += amount;
        (bool ok,) = to.call{value: amount}("");
        require(ok, "transfer failed");
    }

    receive() external payable {}
}
