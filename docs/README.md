# EduFund - Decentralized Crowdfunding DApp for Educational Projects

## 📋 Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Technology Stack](#technology-stack)
4. [Smart Contracts](#smart-contracts)
5. [Frontend Application](#frontend-application)
6. [Installation & Setup](#installation--setup)
7. [Deployment Guide](#deployment-guide)
8. [How to Get Test ETH](#how-to-get-test-eth)
9. [Usage Guide](#usage-guide)
10. [Security Considerations](#security-considerations)
11. [Project Structure](#project-structure)

---

## 📖 Overview

EduFund is a decentralized crowdfunding application (DApp) built on Ethereum for funding educational initiatives such as courses, bootcamps, and learning programs. The platform demonstrates real blockchain interaction using test ETH on Ethereum testnets.

### Key Features

- **Campaign Creation**: Create crowdfunding campaigns with title, funding goal, and deadline
- **Contributions**: Fund campaigns using test ETH via MetaMask
- **Token Rewards**: Receive EDU tokens proportional to contributions (1 ETH = 100 EDU)
- **Campaign Tracking**: Monitor funding progress and time remaining
- **MetaMask Integration**: Full wallet connectivity and transaction signing

### ⚠️ Important Notice

This is an **educational project** designed for blockchain learning purposes only.
- Uses **test ETH** with no real monetary value
- EDU tokens have **no financial value**
- Deployment on Ethereum mainnet is **strictly forbidden**

---

## 🏗️ Architecture

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE                          │
│                    (HTML / CSS / JavaScript)                    │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ ethers.js
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                         METAMASK                                │
│              (Wallet / Transaction Signing)                     │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ JSON-RPC
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    ETHEREUM TESTNET                             │
│              (Sepolia / Holesky / Localhost)                    │
│  ┌─────────────────────┐     ┌─────────────────────┐           │
│  │  Crowdfunding.sol   │────▶│ EducationToken.sol  │           │
│  │                     │     │     (ERC-20)        │           │
│  │ - Create campaigns  │     │                     │           │
│  │ - Accept donations  │     │ - Mint rewards      │           │
│  │ - Track progress    │     │ - Token transfers   │           │
│  │ - Finalize/Withdraw │     │ - Balance tracking  │           │
│  └─────────────────────┘     └─────────────────────┘           │
└─────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **User Action**: User interacts with the frontend (e.g., create campaign, contribute)
2. **Transaction Creation**: Frontend builds transaction using ethers.js
3. **MetaMask Signing**: MetaMask prompts user to sign the transaction
4. **Blockchain Execution**: Transaction is sent to the Ethereum testnet
5. **Contract Execution**: Smart contract processes the transaction
6. **Event Emission**: Contract emits events for frontend tracking
7. **UI Update**: Frontend listens for events and updates the display

---

## 💻 Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| Smart Contracts | Solidity 0.8.20 | Business logic on blockchain |
| Contract Framework | Hardhat | Development, testing, deployment |
| Token Standard | OpenZeppelin ERC-20 | Secure token implementation |
| Frontend | HTML5 / CSS3 / JavaScript | User interface |
| Blockchain Library | ethers.js v5.7 | Blockchain interaction |
| Wallet | MetaMask | Transaction signing |
| Networks | Sepolia, Holesky, Localhost | Ethereum testnets |

---

## 📜 Smart Contracts

### EducationToken.sol (EDU)

A custom ERC-20 token that serves as a reward for contributors.

#### Properties
- **Name**: EducationToken
- **Symbol**: EDU
- **Decimals**: 18 (standard)
- **Conversion Rate**: 1 ETH = 100 EDU

#### Key Functions

```solidity
// Set the authorized crowdfunding contract (owner only, once)
function setCrowdfundingContract(address _crowdfundingContract) external onlyOwner

// Mint rewards to contributors (called by Crowdfunding contract)
function mintReward(address recipient, uint256 ethAmount) external returns (uint256)

// Calculate expected reward for an ETH amount
function calculateReward(uint256 ethAmount) external pure returns (uint256)

// Get token information
function getTokenInfo() external pure returns (string, string, uint8, uint256)
```

#### Events
- `CrowdfundingContractSet(address contractAddress)`
- `RewardMinted(address recipient, uint256 ethContributed, uint256 tokensAwarded)`

---

### Crowdfunding.sol

The main contract managing crowdfunding campaigns.

#### Campaign Structure
```solidity
struct Campaign {
    address creator;      // Campaign creator address
    string title;         // Campaign title/description
    uint256 fundingGoal;  // Target amount in wei
    uint256 deadline;     // Unix timestamp for campaign end
    uint256 totalFunds;   // Total funds raised
    bool finalized;       // Whether campaign is finalized
    bool exists;          // Existence flag
}
```

#### Constants
- `MIN_DURATION`: 1 hour
- `MAX_DURATION`: 365 days
- `MIN_CONTRIBUTION`: 0.001 ETH

#### Key Functions

```solidity
// Create a new campaign
function createCampaign(
    string calldata _title,
    uint256 _fundingGoal,
    uint256 _durationInSeconds
) external returns (uint256 campaignId)

// Contribute to a campaign (payable)
function contribute(uint256 _campaignId) external payable

// Finalize campaign after deadline
function finalizeCampaign(uint256 _campaignId) external

// Withdraw funds (creator only, after finalization)
function withdrawFunds(uint256 _campaignId) external

// Get detailed campaign information
function getCampaignDetails(uint256 _campaignId) external view returns (...)

// Get user's contribution to a campaign
function getUserContribution(uint256 _campaignId, address _contributor) external view

// Check if campaign is active
function isCampaignActive(uint256 _campaignId) external view returns (bool)

// Get time remaining for a campaign
function getTimeRemaining(uint256 _campaignId) external view returns (uint256)

// Get platform statistics
function getPlatformStats() external view returns (uint256, uint256)
```

#### Events
- `CampaignCreated(campaignId, creator, title, fundingGoal, deadline)`
- `ContributionMade(campaignId, contributor, amount, tokensAwarded)`
- `CampaignFinalized(campaignId, totalFunds, goalReached)`
- `FundsWithdrawn(campaignId, creator, amount)`

---

## 🎨 Frontend Application

### File Structure

```
frontend/
├── index.html          # Main HTML file
├── css/
│   └── styles.css      # All styles (responsive)
└── js/
    ├── contract-config.js  # Contract addresses & ABIs
    ├── utils.js            # Helper functions
    └── app.js              # Main application logic
```

### Key Features

1. **Wallet Connection**
   - MetaMask detection
   - Account connection request
   - Network validation

2. **Balance Display**
   - Test ETH balance
   - EDU token balance
   - Total contributions

3. **Campaign Management**
   - Create new campaigns
   - View all campaigns
   - Filter (All, Active, Ended, My Campaigns)

4. **Contribution System**
   - Modal-based contribution interface
   - Reward preview
   - Transaction status tracking

5. **Responsive Design**
   - Mobile-friendly layout
   - Dark theme
   - Smooth animations

---

## 🛠️ Installation & Setup

### Prerequisites

- Node.js v18 or higher
- npm or yarn
- MetaMask browser extension
- Git (optional)

### Step 1: Clone/Download Project

```bash
cd BlockchainCrowdfunding
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Compile Contracts

```bash
npm run compile
```

### Step 4: Run Tests

```bash
npm run test
```

---

## 🚀 Deployment Guide

### Option A: Local Hardhat Network (Recommended for Development)

1. **Start local blockchain**:
   ```bash
   npm run node
   ```
   This starts a local Ethereum node at `http://127.0.0.1:8545`

2. **In a new terminal, deploy contracts**:
   ```bash
   npm run deploy:localhost
   ```

3. **Add Localhost network to MetaMask**:
   - Network Name: `Localhost 8545`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency Symbol: `ETH`

4. **Import test account to MetaMask**:
   - Use one of the private keys shown when starting the Hardhat node
   - Each account has 10,000 test ETH

### Option B: Sepolia Testnet

1. **Get Sepolia ETH** (see [How to Get Test ETH](#how-to-get-test-eth))

2. **Configure environment**:
   Create a `.env` file:
   ```
   SEPOLIA_RPC_URL=https://rpc.sepolia.org
   PRIVATE_KEY=your_wallet_private_key
   ```

3. **Deploy**:
   ```bash
   npm run deploy:sepolia
   ```

### Option C: Holesky Testnet

1. **Get Holesky ETH** (see [How to Get Test ETH](#how-to-get-test-eth))

2. **Configure environment**:
   ```
   HOLESKY_RPC_URL=https://ethereum-holesky.publicnode.com
   PRIVATE_KEY=your_wallet_private_key
   ```

3. **Deploy**:
   ```bash
   npm run deploy:holesky
   ```

### Post-Deployment

After deployment, update `frontend/js/contract-config.js` with the deployed addresses (the deployment script attempts to do this automatically).

---

## 💰 How to Get Test ETH

### Sepolia Testnet

| Faucet | URL | Amount |
|--------|-----|--------|
| Alchemy Sepolia Faucet | https://sepoliafaucet.com | 0.5 ETH/day |
| Infura Sepolia Faucet | https://www.infura.io/faucet/sepolia | 0.5 ETH/day |
| Google Cloud Faucet | https://cloud.google.com/application/web3/faucet/ethereum/sepolia | 0.05 ETH |

### Holesky Testnet

| Faucet | URL | Amount |
|--------|-----|--------|
| PK910 Faucet | https://holesky-faucet.pk910.de | Mining-based |
| Quicknode Faucet | https://faucet.quicknode.com/ethereum/holesky | 0.1 ETH |

### Local Network

When using Hardhat's local network, each pre-funded account has 10,000 ETH automatically.

---

## 📱 Usage Guide

### 1. Connect Wallet

1. Open `frontend/index.html` in a browser
2. Click "Connect MetaMask"
3. Approve the connection request
4. Ensure you're on a supported network

### 2. Create a Campaign

1. Click "Show Form" in the Create Campaign section
2. Enter:
   - Campaign Title (e.g., "Blockchain Development Bootcamp")
   - Funding Goal in ETH (e.g., 1.0)
   - Duration in days (1-365)
3. Click "Create Campaign"
4. Confirm the transaction in MetaMask
5. Wait for confirmation

### 3. Contribute to a Campaign

1. Find an active campaign
2. Click "Contribute"
3. Enter contribution amount (min 0.001 ETH)
4. View expected EDU reward
5. Click "Contribute"
6. Confirm in MetaMask
7. Receive EDU tokens automatically

### 4. View Campaign Details

- Click "Details" on any campaign card
- See full funding progress, deadline, and your contribution

### 5. Finalize Campaign

- After deadline passes, anyone can click "Finalize"
- This marks the campaign as complete

### 6. Withdraw Funds

- Campaign creators can withdraw after finalization
- Click "Withdraw" on your finalized campaigns

---

## 🔒 Security Considerations

### Smart Contract Security

1. **Access Control**
   - Only the authorized Crowdfunding contract can mint EDU tokens
   - Only campaign creators can withdraw funds

2. **Input Validation**
   - Campaign titles cannot be empty
   - Funding goals must be > 0
   - Durations are bounded (1 hour to 365 days)
   - Minimum contribution enforced

3. **State Management**
   - Campaigns can only be finalized once
   - Funds can only be withdrawn from finalized campaigns
   - Uses `exists` flag to validate campaign existence

4. **Reentrancy Protection**
   - State changes before external calls
   - Uses low-level call with return value check

### Frontend Security

1. **Network Validation**
   - Checks for supported networks
   - Warns user about wrong network

2. **Input Sanitization**
   - HTML escaping for user input
   - Number validation for amounts

3. **Error Handling**
   - Comprehensive error parsing
   - User-friendly error messages

---

## 📁 Project Structure

```
BlockchainCrowdfunding/
├── contracts/                    # Solidity smart contracts
│   ├── EducationToken.sol        # ERC-20 reward token
│   └── Crowdfunding.sol          # Main crowdfunding logic
├── frontend/                     # Web application
│   ├── index.html                # Main HTML page
│   ├── css/
│   │   └── styles.css            # Styling
│   └── js/
│       ├── contract-config.js    # Contract configuration
│       ├── utils.js              # Utility functions
│       └── app.js                # Main application
├── scripts/
│   └── deploy.js                 # Deployment script
├── test/
│   └── Crowdfunding.test.js      # Contract tests
├── deployments/                  # Deployment records (auto-generated)
├── artifacts/                    # Compiled contracts (auto-generated)
├── cache/                        # Hardhat cache (auto-generated)
├── hardhat.config.js             # Hardhat configuration
├── package.json                  # Project dependencies
└── docs/
    └── README.md                 # This documentation
```

---

## 🧪 Testing

Run the test suite:

```bash
npm run test
```

### Test Coverage

The test suite includes:

- **EducationToken Tests**
  - Token properties (name, symbol, decimals)
  - Reward calculation
  - Minting restrictions
  - Configuration controls

- **Campaign Creation Tests**
  - Successful creation
  - Input validation
  - ID assignment

- **Contribution Tests**
  - Contribution acceptance
  - Fund tracking
  - Token minting
  - Minimum amount enforcement

- **Lifecycle Tests**
  - Time remaining calculation
  - Deadline enforcement
  - Finalization flow

- **Withdrawal Tests**
  - Creator authorization
  - State requirements
  - Fund transfer

---

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

## 🙏 Acknowledgments

- OpenZeppelin for secure contract implementations
- Hardhat for the development framework
- Ethereum Foundation for testnet infrastructure
- MetaMask for wallet integration

---

**⚠️ Disclaimer**: This is an educational project. The smart contracts and tokens have no real monetary value. Do not use real cryptocurrency with this application. Always verify you are connected to a testnet before transacting.
