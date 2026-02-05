// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title EducationToken (EDU)
 * @author Educational Project
 * @notice ERC-20 reward token for crowdfunding contributions
 * @dev This token has NO monetary value and is used for educational purposes only
 * 
 * Token Properties:
 * - Name: EducationToken
 * - Symbol: EDU
 * - Decimals: 18 (standard ERC-20)
 * - Minting: Only by authorized Crowdfunding contract
 * - Purpose: Demonstrate tokenization concepts in blockchain education
 */
contract EducationToken is ERC20, Ownable {
    
    // ============ State Variables ============
    
    /// @notice Address of the Crowdfunding contract authorized to mint tokens
    address public crowdfundingContract;
    
    /// @notice Conversion rate: 1 ETH = 100 EDU tokens (in wei: 1e18 wei = 100e18 EDU)
    uint256 public constant TOKENS_PER_ETH = 100;
    
    /// @notice Total amount of tokens minted across all contributions
    uint256 public totalMinted;
    
    // ============ Events ============
    
    /// @notice Emitted when the crowdfunding contract address is set
    event CrowdfundingContractSet(address indexed contractAddress);
    
    /// @notice Emitted when tokens are minted as rewards
    event RewardMinted(
        address indexed recipient,
        uint256 ethContributed,
        uint256 tokensAwarded
    );
    
    // ============ Errors ============
    
    /// @notice Thrown when caller is not the authorized crowdfunding contract
    error OnlyCrowdfundingContract();
    
    /// @notice Thrown when trying to set zero address as crowdfunding contract
    error ZeroAddressNotAllowed();
    
    /// @notice Thrown when crowdfunding contract is already set
    error CrowdfundingContractAlreadySet();
    
    // ============ Modifiers ============
    
    /// @notice Restricts function access to the crowdfunding contract only
    modifier onlyCrowdfunding() {
        if (msg.sender != crowdfundingContract) {
            revert OnlyCrowdfundingContract();
        }
        _;
    }
    
    // ============ Constructor ============
    
    /**
     * @notice Initializes the EducationToken contract
     * @dev Sets token name and symbol, assigns deployer as owner
     */
    constructor() ERC20("EducationToken", "EDU") Ownable(msg.sender) {
        // Token is initialized with zero supply
        // Tokens are minted when users contribute to campaigns
    }
    
    // ============ External Functions ============
    
    /**
     * @notice Sets the address of the authorized Crowdfunding contract
     * @dev Can only be called once by the owner
     * @param _crowdfundingContract Address of the deployed Crowdfunding contract
     */
    function setCrowdfundingContract(address _crowdfundingContract) external onlyOwner {
        if (_crowdfundingContract == address(0)) {
            revert ZeroAddressNotAllowed();
        }
        if (crowdfundingContract != address(0)) {
            revert CrowdfundingContractAlreadySet();
        }
        
        crowdfundingContract = _crowdfundingContract;
        emit CrowdfundingContractSet(_crowdfundingContract);
    }
    
    /**
     * @notice Mints reward tokens to a contributor
     * @dev Only callable by the authorized Crowdfunding contract
     * @param recipient Address to receive the reward tokens
     * @param ethAmount Amount of ETH contributed (in wei)
     * @return tokenAmount Amount of EDU tokens minted
     * 
     * Conversion: 1 ETH = 100 EDU
     * Example: 0.5 ETH contribution = 50 EDU tokens
     */
    function mintReward(
        address recipient,
        uint256 ethAmount
    ) external onlyCrowdfunding returns (uint256 tokenAmount) {
        // Calculate token amount: (ethAmount * TOKENS_PER_ETH)
        // Since both ETH and EDU use 18 decimals, the math is straightforward
        tokenAmount = ethAmount * TOKENS_PER_ETH;
        
        // Mint tokens to the contributor
        _mint(recipient, tokenAmount);
        
        // Update total minted counter
        totalMinted += tokenAmount;
        
        emit RewardMinted(recipient, ethAmount, tokenAmount);
        
        return tokenAmount;
    }
    
    // ============ View Functions ============
    
    /**
     * @notice Calculates how many EDU tokens would be awarded for a given ETH amount
     * @param ethAmount Amount of ETH (in wei) to calculate rewards for
     * @return Expected EDU token reward amount
     */
    function calculateReward(uint256 ethAmount) external pure returns (uint256) {
        return ethAmount * TOKENS_PER_ETH;
    }
    
    /**
     * @notice Returns token information for display purposes
     * @return tokenName The name of the token
     * @return tokenSymbol The symbol of the token
     * @return tokenDecimals The number of decimals
     * @return conversionRate Tokens per ETH
     */
    function getTokenInfo() external pure returns (
        string memory tokenName,
        string memory tokenSymbol,
        uint8 tokenDecimals,
        uint256 conversionRate
    ) {
        return ("EducationToken", "EDU", 18, TOKENS_PER_ETH);
    }
}
