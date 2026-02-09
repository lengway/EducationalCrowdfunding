// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./EducationToken.sol";

/**
 * @title Crowdfunding
 * @author Educational Project
 * @notice Decentralized crowdfunding platform for educational initiatives
 * @dev Allows creation of campaigns, contributions with test ETH, and EDU token rewards
 * 
 * IMPORTANT: This contract is designed for Ethereum testnets only.
 * DO NOT deploy to mainnet. Uses test ETH with no real monetary value.
 * 
 * Features:
 * - Create campaigns with title, funding goal, and deadline
 * - Contribute test ETH to active campaigns
 * - Receive EDU tokens proportional to contribution
 * - Track individual and total contributions
 * - Finalize campaigns after deadline
 */
contract Crowdfunding {
    
    // ============ Structs ============
    
    /**
     * @notice Represents a crowdfunding campaign
     * @param creator Address that created the campaign
     * @param title Name/description of the educational project
     * @param fundingGoal Target amount to raise (in wei)
     * @param deadline Unix timestamp when campaign ends
     * @param totalFunds Total amount raised so far (in wei)
     * @param finalized Whether the campaign has been finalized
     * @param exists Flag to check if campaign exists
     */
    struct Campaign {
        address creator;
        string title;
        uint256 fundingGoal;
        uint256 deadline;
        uint256 totalFunds;
        bool finalized;
        bool exists;
    }
    
    // ============ State Variables ============
    
    /// @notice Reference to the EducationToken contract for minting rewards
    EducationToken public educationToken;
    
    /// @notice Counter for generating unique campaign IDs
    uint256 public campaignCount;
    
    /// @notice Minimum campaign duration (1 hour)
    uint256 public constant MIN_DURATION = 1 hours;
    
    /// @notice Maximum campaign duration (365 days)
    uint256 public constant MAX_DURATION = 365 days;
    
    /// @notice Minimum contribution amount (0.001 ETH)
    uint256 public constant MIN_CONTRIBUTION = 0.001 ether;
    
    /// @notice Mapping from campaign ID to Campaign struct
    mapping(uint256 => Campaign) public campaigns;
    
    /// @notice Mapping from campaign ID => contributor address => contribution amount
    mapping(uint256 => mapping(address => uint256)) public contributions;
    
    /// @notice Mapping to track total contributions per user across all campaigns
    mapping(address => uint256) public totalUserContributions;
    
    /// @notice Array of all campaign IDs for enumeration
    uint256[] public allCampaignIds;

    /// @notice Donation record per campaign
    struct Donation {
        address contributor;
        uint256 amount;
        string comment;
    }

    /// @notice Mapping from campaign ID to list of donations
    mapping(uint256 => Donation[]) public donations;
    
    // ============ Events ============
    
    /// @notice Emitted when a new campaign is created
    event CampaignCreated(
        uint256 indexed campaignId,
        address indexed creator,
        string title,
        uint256 fundingGoal,
        uint256 deadline
    );
    
    /// @notice Emitted when a contribution is made
    event ContributionMade(
        uint256 indexed campaignId,
        address indexed contributor,
        uint256 amount,
        uint256 tokensAwarded,
        string comment
    );
    
    /// @notice Emitted when a campaign is finalized
    event CampaignFinalized(
        uint256 indexed campaignId,
        uint256 totalFunds,
        bool goalReached
    );
    
    /// @notice Emitted when funds are withdrawn by campaign creator
    event FundsWithdrawn(
        uint256 indexed campaignId,
        address indexed creator,
        uint256 amount
    );
    
    // ============ Errors ============
    
    error CampaignDoesNotExist();
    error CampaignNotActive();
    error CampaignStillActive();
    error CampaignAlreadyFinalized();
    error InvalidFundingGoal();
    error InvalidDuration();
    error ContributionTooSmall();
    error EmptyTitle();
    error NotCampaignCreator();
    error NoFundsToWithdraw();
    error TransferFailed();
    
    // ============ Constructor ============
    
    /**
     * @notice Initializes the Crowdfunding contract
     * @param _educationToken Address of the deployed EducationToken contract
     */
    constructor(address _educationToken) {
        educationToken = EducationToken(_educationToken);
    }
    
    // ============ External Functions ============
    
    /**
     * @notice Creates a new crowdfunding campaign
     * @param _title Title/description of the educational project
     * @param _fundingGoal Target amount to raise in wei
     * @param _durationInSeconds How long the campaign should run
     * @return campaignId The unique identifier for the new campaign
     * 
     * Requirements:
     * - Title cannot be empty
     * - Funding goal must be greater than 0
     * - Duration must be between MIN_DURATION and MAX_DURATION
     */
    function createCampaign(
        string calldata _title,
        uint256 _fundingGoal,
        uint256 _durationInSeconds
    ) external returns (uint256 campaignId) {
        // Validate inputs
        if (bytes(_title).length == 0) {
            revert EmptyTitle();
        }
        if (_fundingGoal == 0) {
            revert InvalidFundingGoal();
        }
        if (_durationInSeconds < MIN_DURATION || _durationInSeconds > MAX_DURATION) {
            revert InvalidDuration();
        }
        
        // Generate campaign ID
        campaignId = campaignCount++;
        
        // Calculate deadline
        uint256 deadline = block.timestamp + _durationInSeconds;
        
        // Create campaign
        campaigns[campaignId] = Campaign({
            creator: msg.sender,
            title: _title,
            fundingGoal: _fundingGoal,
            deadline: deadline,
            totalFunds: 0,
            finalized: false,
            exists: true
        });
        
        // Add to campaign list
        allCampaignIds.push(campaignId);
        
        emit CampaignCreated(
            campaignId,
            msg.sender,
            _title,
            _fundingGoal,
            deadline
        );
        
        return campaignId;
    }
    
    /**
     * @notice Contribute test ETH to a campaign
     * @param _campaignId ID of the campaign to contribute to
     * 
     * Requirements:
     * - Campaign must exist
     * - Campaign must not be past deadline
     * - Campaign must not be finalized
     * - Contribution must be at least MIN_CONTRIBUTION
     * 
     * Effects:
     * - Updates campaign total funds
     * - Records individual contribution
     * - Mints EDU tokens as reward
     */
    function contribute(uint256 _campaignId, string calldata _comment) external payable {
        Campaign storage campaign = campaigns[_campaignId];

        // Validate campaign
        if (!campaign.exists) {
            revert CampaignDoesNotExist();
        }
        if (block.timestamp >= campaign.deadline) {
            revert CampaignNotActive();
        }
        if (campaign.finalized) {
            revert CampaignAlreadyFinalized();
        }
        if (msg.value < MIN_CONTRIBUTION) {
            revert ContributionTooSmall();
        }

        // Update campaign funds
        campaign.totalFunds += msg.value;

        // Record contribution
        contributions[_campaignId][msg.sender] += msg.value;
        totalUserContributions[msg.sender] += msg.value;

        // Record donation with comment
        donations[_campaignId].push(Donation({
            contributor: msg.sender,
            amount: msg.value,
            comment: _comment
        }));

        // Mint reward tokens (1 ETH = 100 EDU)
        uint256 tokensAwarded = educationToken.mintReward(msg.sender, msg.value);

        emit ContributionMade(
            _campaignId,
            msg.sender,
            msg.value,
            tokensAwarded,
            _comment
        );
    }
    
    /**
     * @notice Finalize a campaign after its deadline
     * @param _campaignId ID of the campaign to finalize
     * 
     * Requirements:
     * - Campaign must exist
     * - Campaign deadline must have passed
     * - Campaign must not already be finalized
     * 
     * Effects:
     * - Marks campaign as finalized
     * - Emits event indicating success status
     */
    function finalizeCampaign(uint256 _campaignId) external {
        Campaign storage campaign = campaigns[_campaignId];
        
        if (!campaign.exists) {
            revert CampaignDoesNotExist();
        }
        if (block.timestamp < campaign.deadline) {
            revert CampaignStillActive();
        }
        if (campaign.finalized) {
            revert CampaignAlreadyFinalized();
        }
        
        campaign.finalized = true;
        
        bool goalReached = campaign.totalFunds >= campaign.fundingGoal;
        
        emit CampaignFinalized(
            _campaignId,
            campaign.totalFunds,
            goalReached
        );
    }
    
    /**
     * @notice Withdraw funds from a finalized campaign
     * @param _campaignId ID of the campaign to withdraw from
     * 
     * Requirements:
     * - Caller must be the campaign creator
     * - Campaign must be finalized
     * - Campaign must have funds to withdraw
     */
    function withdrawFunds(uint256 _campaignId) external {
        Campaign storage campaign = campaigns[_campaignId];
        
        if (!campaign.exists) {
            revert CampaignDoesNotExist();
        }
        if (msg.sender != campaign.creator) {
            revert NotCampaignCreator();
        }
        if (!campaign.finalized) {
            revert CampaignNotActive();
        }
        if (campaign.totalFunds == 0) {
            revert NoFundsToWithdraw();
        }
        
        uint256 amount = campaign.totalFunds;
        campaign.totalFunds = 0;
        
        (bool success, ) = payable(msg.sender).call{value: amount}("");
        if (!success) {
            revert TransferFailed();
        }
        
        emit FundsWithdrawn(_campaignId, msg.sender, amount);
    }
    
    // ============ View Functions ============
    
    /**
     * @notice Get detailed information about a campaign
     * @param _campaignId ID of the campaign
     * @return creator Address of campaign creator
     * @return title Campaign title
     * @return fundingGoal Target funding amount
     * @return deadline Campaign end timestamp
     * @return totalFunds Amount raised so far
     * @return finalized Whether campaign is finalized
     * @return isActive Whether campaign is currently accepting contributions
     * @return percentFunded Percentage of goal reached (0-100+)
     */
    function getCampaignDetails(uint256 _campaignId) external view returns (
        address creator,
        string memory title,
        uint256 fundingGoal,
        uint256 deadline,
        uint256 totalFunds,
        bool finalized,
        bool isActive,
        uint256 percentFunded
    ) {
        Campaign storage campaign = campaigns[_campaignId];
        
        if (!campaign.exists) {
            revert CampaignDoesNotExist();
        }
        
        isActive = !campaign.finalized && block.timestamp < campaign.deadline;
        percentFunded = campaign.fundingGoal > 0 
            ? (campaign.totalFunds * 100) / campaign.fundingGoal 
            : 0;
        
        return (
            campaign.creator,
            campaign.title,
            campaign.fundingGoal,
            campaign.deadline,
            campaign.totalFunds,
            campaign.finalized,
            isActive,
            percentFunded
        );
    }
    
    /**
     * @notice Get a user's contribution to a specific campaign
     * @param _campaignId ID of the campaign
     * @param _contributor Address of the contributor
     * @return Amount contributed in wei
     */
    function getUserContribution(
        uint256 _campaignId,
        address _contributor
    ) external view returns (uint256) {
        return contributions[_campaignId][_contributor];
    }
    
    /**
     * @notice Get total number of campaigns created
     * @return Number of campaigns
     */
    function getTotalCampaigns() external view returns (uint256) {
        return campaignCount;
    }
    
    /**
     * @notice Get all campaign IDs
     * @return Array of all campaign IDs
     */
    function getAllCampaignIds() external view returns (uint256[] memory) {
        return allCampaignIds;
    }
    
    /**
     * @notice Check if a campaign is currently active
     * @param _campaignId ID of the campaign
     * @return True if campaign is accepting contributions
     */
    function isCampaignActive(uint256 _campaignId) external view returns (bool) {
        Campaign storage campaign = campaigns[_campaignId];
        return campaign.exists && 
               !campaign.finalized && 
               block.timestamp < campaign.deadline;
    }
    
    /**
     * @notice Get time remaining for a campaign
     * @param _campaignId ID of the campaign
     * @return Seconds remaining, or 0 if deadline passed
     */
    function getTimeRemaining(uint256 _campaignId) external view returns (uint256) {
        Campaign storage campaign = campaigns[_campaignId];
        if (!campaign.exists || block.timestamp >= campaign.deadline) {
            return 0;
        }
        return campaign.deadline - block.timestamp;
    }
    
    /**
     * @notice Get summary statistics for the platform
     * @return totalCampaigns Total number of campaigns
     * @return totalContributions Sum of all contributions
     */
    function getPlatformStats() external view returns (
        uint256 totalCampaigns,
        uint256 totalContributions
    ) {
        totalCampaigns = campaignCount;
        
        for (uint256 i = 0; i < allCampaignIds.length; i++) {
            totalContributions += campaigns[allCampaignIds[i]].totalFunds;
        }
        
        return (totalCampaigns, totalContributions);
    }

    /**
     * @notice Get list of donations for a campaign
     * @param _campaignId ID of the campaign
     * @return contributors Array of contributor addresses
     * @return amounts Array of donation amounts (wei)
     * @return comments Array of donation comments
     */
    function getDonations(uint256 _campaignId) external view returns (
        address[] memory contributors,
        uint256[] memory amounts,
        string[] memory comments
    ) {
        Donation[] storage list = donations[_campaignId];
        uint256 len = list.length;
        contributors = new address[](len);
        amounts = new uint256[](len);
        comments = new string[](len);

        for (uint256 i = 0; i < len; i++) {
            contributors[i] = list[i].contributor;
            amounts[i] = list[i].amount;
            comments[i] = list[i].comment;
        }

        return (contributors, amounts, comments);
    }
}
