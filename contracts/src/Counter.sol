// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice A counter that anyone can increase. For practice only.
contract Counter {
    event Increased(address indexed by, uint256 value);

    uint256 public value;

    function increase() external {
        value += 1;
        emit Increased(msg.sender, value);
    }
}
