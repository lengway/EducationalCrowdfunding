// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";

// Interface for safe contract calls
interface ICrowdfunding {
    function updateCampaignStatus(uint256 campaignId, uint8 newStatus) external;
}

contract CampaignGovernance is AccessControl {

    // ========= Roles =========

    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant MODERATOR_ROLE = keccak256("MODERATOR_ROLE");

    // ========= Events =========

    event RoleGrantedCustom(address indexed user, bytes32 role, address indexed grantedBy);
    event RoleRevokedCustom(address indexed user, bytes32 role, address indexed revokedBy);

    // ========= Constructor =========

    constructor(address initialAdmin) {
        // DEFAULT_ADMIN управляет ADMIN
        _grantRole(DEFAULT_ADMIN_ROLE, initialAdmin);

        // Настройка иерархии
        _setRoleAdmin(ADMIN_ROLE, DEFAULT_ADMIN_ROLE);
        _setRoleAdmin(MODERATOR_ROLE, ADMIN_ROLE);

        // Выдаём первую роль ADMIN
        _grantRole(ADMIN_ROLE, initialAdmin);
    }

    // ========= Role Management =========

    function grantAdmin(address user)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        grantRole(ADMIN_ROLE, user);
        emit RoleGrantedCustom(user, ADMIN_ROLE, msg.sender);
    }

    function grantModerator(address user)
        external
        onlyRole(ADMIN_ROLE)
    {
        grantRole(MODERATOR_ROLE, user);
        emit RoleGrantedCustom(user, MODERATOR_ROLE, msg.sender);
    }

    function revoke(bytes32 role, address user)
        external
        onlyRole(getRoleAdmin(role))
    {
        revokeRole(role, user);
        emit RoleRevokedCustom(user, role, msg.sender);
    }

    // ========= Campaign Management =========

    function approveCampaign(address crowdfundingContract, uint256 campaignId)
        external
        onlyRole(MODERATOR_ROLE)
    {
        require(crowdfundingContract != address(0), "Invalid contract address");
        ICrowdfunding(crowdfundingContract).updateCampaignStatus(campaignId, 1);
    }

    function suspendCampaign(address crowdfundingContract, uint256 campaignId)
        external
        onlyRole(MODERATOR_ROLE)
    {
        require(crowdfundingContract != address(0), "Invalid contract address");
        ICrowdfunding(crowdfundingContract).updateCampaignStatus(campaignId, 2);
    }

    // ========= View Helpers =========

    function isAdmin(address user) external view returns (bool) {
        return hasRole(ADMIN_ROLE, user);
    }

    function isModerator(address user) external view returns (bool) {
        return hasRole(MODERATOR_ROLE, user);
    }
}
