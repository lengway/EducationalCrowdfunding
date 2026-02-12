// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./EducationToken.sol";
import "./Governance.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract Crowdfunding is Ownable, ReentrancyGuard {

    // ========= Struct =========

    struct Campaign {
        address creator;
        string title;
        uint256 fundingGoal;
        uint256 deadline;
        uint256 totalFunds;
        bool finalized;
        bool exists;
    }

    enum CampaignStatus { Pending, Approved, Suspended }

    // ========= State =========

    EducationToken public educationToken;
    CampaignGovernance public governance;

    uint256 public campaignCount;
    uint256 public totalPlatformRaised;

    uint256 public constant MIN_DURATION = 1 hours;
    uint256 public constant MAX_DURATION = 365 days;
    uint256 public constant MIN_CONTRIBUTION = 0.001 ether;

    mapping(uint256 => Campaign) public campaigns;
    mapping(uint256 => CampaignStatus) public campaignStatus;
    mapping(uint256 => mapping(address => uint256)) public contributions;

    // ========= Events =========

    event CampaignCreated(uint256 indexed id, address indexed creator);
    event ContributionMade(uint256 indexed id, address indexed contributor, uint256 amount);
    event CampaignStatusChanged(uint256 indexed id, CampaignStatus oldStatus, CampaignStatus newStatus);
    event CampaignFinalized(uint256 indexed id, bool goalReached);
    event FundsWithdrawn(uint256 indexed id, uint256 amount);
    event RefundIssued(uint256 indexed id, address indexed contributor, uint256 amount);

    // ========= Constructor =========

    constructor(address _token, address _governance)
        Ownable(msg.sender)
    {
        require(_token != address(0), "Invalid token address");
        require(_governance != address(0), "Invalid governance address");
        educationToken = EducationToken(_token);
        governance = CampaignGovernance(_governance);
    }

    // ========= Modifiers =========

    modifier onlyGovernance() {
        require(msg.sender == address(governance), "Not governance");
        _;
    }

    // ========= Core Logic =========

    function createCampaign(
        string calldata _title,
        uint256 _goal,
        uint256 _duration
    ) external returns (uint256 id) {

        require(bytes(_title).length > 0, "Empty title");
        require(_goal > 0, "Invalid goal");
        require(_duration >= MIN_DURATION && _duration <= MAX_DURATION, "Invalid duration");

        id = campaignCount++;

        campaigns[id] = Campaign({
            creator: msg.sender,
            title: _title,
            fundingGoal: _goal,
            deadline: block.timestamp + _duration,
            totalFunds: 0,
            finalized: false,
            exists: true
        });

        campaignStatus[id] = CampaignStatus.Pending;

        emit CampaignCreated(id, msg.sender);
    }

    function contribute(uint256 id)
        external
        payable
        nonReentrant
    {
        Campaign storage c = campaigns[id];

        require(c.exists, "No campaign");
        require(campaignStatus[id] == CampaignStatus.Approved, "Not approved");
        require(!c.finalized, "Finalized");
        require(block.timestamp < c.deadline, "Expired");
        require(msg.value >= MIN_CONTRIBUTION, "Too small");

        c.totalFunds += msg.value;
        totalPlatformRaised += msg.value;

        contributions[id][msg.sender] += msg.value;

        educationToken.mintReward(msg.sender, msg.value);

        emit ContributionMade(id, msg.sender, msg.value);
    }

    function finalize(uint256 id) external {
        Campaign storage c = campaigns[id];

        require(c.exists, "No campaign");
        require(block.timestamp >= c.deadline, "Still active");
        require(!c.finalized, "Already finalized");

        c.finalized = true;

        bool reached = c.totalFunds >= c.fundingGoal;

        emit CampaignFinalized(id, reached);
    }

    function withdraw(uint256 id)
        external
        nonReentrant
    {
        Campaign storage c = campaigns[id];

        require(c.exists, "No campaign");
        require(msg.sender == c.creator, "Not creator");
        require(c.finalized, "Not finalized");
        require(c.totalFunds >= c.fundingGoal, "Goal not reached");
        require(c.totalFunds > 0, "No funds");

        uint256 amount = c.totalFunds;
        c.totalFunds = 0;

        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Transfer failed");

        emit FundsWithdrawn(id, amount);
    }

    function refund(uint256 id)
        external
        nonReentrant
    {
        Campaign storage c = campaigns[id];

        require(c.exists, "No campaign");
        require(c.finalized, "Not finalized");
        require(c.totalFunds < c.fundingGoal, "Goal was reached");
        
        uint256 amount = contributions[id][msg.sender];
        require(amount > 0, "No contribution");

        contributions[id][msg.sender] = 0;
        c.totalFunds -= amount;

        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Refund failed");

        emit RefundIssued(id, msg.sender, amount);
    }

    // ========= Governance Hook =========

    function updateCampaignStatus(
        uint256 id,
        CampaignStatus newStatus
    )
        external
        onlyGovernance
    {
        require(campaigns[id].exists, "No campaign");

        CampaignStatus old = campaignStatus[id];
        campaignStatus[id] = newStatus;

        emit CampaignStatusChanged(id, old, newStatus);
    }

    function setGovernance(address newGov)
        external
        onlyOwner
    {
        require(newGov != address(0), "Invalid governance address");
        governance = CampaignGovernance(newGov);
    }
}
