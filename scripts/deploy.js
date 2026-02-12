/**
 * Deployment Script for EduFund Contracts
 * 
 * This script deploys the EducationToken and Crowdfunding contracts
 * to the specified network (localhost, Sepolia, or Holesky).
 * 
 * Usage:
 *   npx hardhat run scripts/deploy.js --network localhost
 *   npx hardhat run scripts/deploy.js --network sepolia
 *   npx hardhat run scripts/deploy.js --network holesky
 */

const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("╔════════════════════════════════════════════════════════════╗");
    console.log("║         EduFund - Decentralized Crowdfunding DApp          ║");
    console.log("║                   Contract Deployment                       ║");
    console.log("╚════════════════════════════════════════════════════════════╝");
    console.log();

    // Get network information
    const network = await hre.ethers.provider.getNetwork();
    const [deployer] = await hre.ethers.getSigners();
    const balance = await hre.ethers.provider.getBalance(deployer.address);

    console.log("📡 Network Information:");
    console.log(`   Network: ${network.name} (Chain ID: ${network.chainId})`);
    console.log(`   Deployer: ${deployer.address}`);
    console.log(`   Balance: ${hre.ethers.formatEther(balance)} ETH`);
    console.log();

    // Validate not mainnet
    if (network.chainId === 1n) {
        console.error("❌ ERROR: Deployment to Ethereum mainnet is FORBIDDEN!");
        console.error("   This DApp is designed for testnets only.");
        process.exit(1);
    }

    // Check minimum balance
    const minBalance = hre.ethers.parseEther("0.01");
    if (balance < minBalance) {
        console.error("❌ ERROR: Insufficient balance for deployment.");
        console.error(`   Required: At least 0.01 ETH`);
        console.error(`   Current: ${hre.ethers.formatEther(balance)} ETH`);
        process.exit(1);
    }

    console.log("🚀 Starting deployment...");
    console.log();

    // ============================================
    // Deploy EducationToken
    // ============================================
    console.log("📦 Deploying EducationToken (EDU)...");
    
    const EducationToken = await hre.ethers.getContractFactory("EducationToken");
    const educationToken = await EducationToken.deploy();
    await educationToken.waitForDeployment();
    
    const eduTokenAddress = await educationToken.getAddress();
    console.log(`   ✅ EducationToken deployed to: ${eduTokenAddress}`);
    console.log();

    // Deploy Governance contract first (need to know crowdfunding address)
    console.log("📦 Deploying Governance contract...");
    const Governance = await hre.ethers.getContractFactory("CampaignGovernance");
    // Deploy Governance with the deployer as initial admin
    const governance = await Governance.deploy(deployer.address);
    await governance.waitForDeployment();
    
    const governanceAddress = await governance.getAddress();
    console.log(`   ✅ Governance deployed to: ${governanceAddress}`);
    console.log();
    
    // ============================================
    // Deploy Crowdfunding
    // ============================================
    console.log("📦 Deploying Crowdfunding contract...");
    
    const Crowdfunding = await hre.ethers.getContractFactory("Crowdfunding");
    const crowdfunding = await Crowdfunding.deploy(eduTokenAddress, governanceAddress);
    await crowdfunding.waitForDeployment();
    
    const crowdfundingAddress = await crowdfunding.getAddress();
    console.log(`   ✅ Crowdfunding deployed to: ${crowdfundingAddress}`);
    console.log();

    // ============================================
    // Link Contracts Together
    // ============================================
    console.log("🔗 Linking contracts...");
    
    // Update Crowdfunding with governance address
    console.log("   Setting Governance in Crowdfunding...");
    const setCrowdTx = await crowdfunding.setGovernance(governanceAddress);
    await setCrowdTx.wait();
    
    console.log("   ✅ Contracts linked successfully!");
    console.log();
    
    // ============================================
    // Configure EducationToken
    // ============================================
    console.log("⚙️  Configuring EducationToken...");
    console.log("   Setting Crowdfunding contract as authorized minter...");
    
    const setTx = await educationToken.setCrowdfundingContract(await crowdfunding.getAddress());
    await setTx.wait();
    
    console.log("   ✅ Configuration complete!");
    console.log();

    // ============================================
    // Verify Deployment
    // ============================================
    console.log("🔍 Verifying deployment...");
    
    const linkedCrowdfunding = await educationToken.crowdfundingContract();
    const linkedToken = await crowdfunding.educationToken();
    const linkedGovernance = await crowdfunding.governance();
    
    if (linkedCrowdfunding === (await crowdfunding.getAddress()) && 
        linkedToken === eduTokenAddress &&
        linkedGovernance === governanceAddress) {
        console.log("   ✅ Contracts are correctly linked!");
    } else {
        console.error("   ❌ Contract linking verification failed!");
    }
    console.log();

    // ============================================
    // Update Frontend Configuration
    // ============================================
    console.log("📝 Updating frontend configuration...");
    
    const configPath = path.join(__dirname, "..", "frontend", "js", "contract-config.js");
    
    try {
        let configContent = fs.readFileSync(configPath, "utf8");
        
        // Update addresses for current network
        const chainId = Number(network.chainId);
        
        // Update all contract addresses
        if (configContent.includes(`${chainId}:`)) {
            // Update educationToken
            configContent = configContent.replace(
                new RegExp(`(${chainId}:\\s*{\\s*educationToken:\\s*)"[^"]*"`),
                `$1"${eduTokenAddress}"`
            );
            // Update crowdfunding
            configContent = configContent.replace(
                new RegExp(`(${chainId}:[^}]*crowdfunding:\\s*)"[^"]*"`),
                `$1"${await crowdfunding.getAddress()}"`
            );
            // Add governance if not exists
            if (!configContent.includes("governance")) {
                configContent = configContent.replace(
                    new RegExp(`(${chainId}:\\s*{[^}]*crowdfunding:\\s*"[^"]*")`),
                    `$1,\n        governance: "${governanceAddress}"`
                );
            } else {
                configContent = configContent.replace(
                    new RegExp(`(${chainId}:[^}]*governance:\\s*)"[^"]*"`),
                    `$1"${governanceAddress}"`
                );
            }
        }
        
        fs.writeFileSync(configPath, configContent);
        console.log("   ✅ Frontend configuration updated!");
    } catch (error) {
        console.log("   ⚠️  Could not auto-update frontend config. Please update manually.");
    }
    console.log();

    // ============================================
    // Deployment Summary
    // ============================================
    console.log("╔════════════════════════════════════════════════════════════╗");
    console.log("║                   DEPLOYMENT SUMMARY                        ║");
    console.log("╠════════════════════════════════════════════════════════════╣");
    console.log(`║ Network:          ${network.name.padEnd(40)}║`);
    console.log(`║ Chain ID:         ${String(network.chainId).padEnd(40)}║`);
    console.log("╠════════════════════════════════════════════════════════════╣");
    console.log("║ Contract Addresses:                                        ║");
    console.log(`║ EducationToken:   ${eduTokenAddress.padEnd(40)}║`);
    console.log(`║ Crowdfunding:     ${(await crowdfunding.getAddress()).padEnd(40)}║`);
    console.log(`║ Governance:       ${governanceAddress.padEnd(40)}║`);
    console.log("╚════════════════════════════════════════════════════════════╝");
    console.log();

    // ============================================
    // Next Steps
    // ============================================
    console.log("📋 Next Steps:");
    console.log("   1. Copy the contract addresses above");
    console.log("   2. Update frontend/js/contract-config.js if not auto-updated");
    console.log("   3. Open frontend/index.html in a browser");
    console.log("   4. Connect MetaMask to the same network");
    console.log("   5. Start creating campaigns!");
    console.log();

    // Save deployment info to file
    const deploymentInfo = {
        network: network.name,
        chainId: Number(network.chainId),
        deployer: deployer.address,
        contracts: {
            educationToken: eduTokenAddress,
            crowdfunding: await crowdfunding.getAddress(),
            governance: governanceAddress
        },
        timestamp: new Date().toISOString()
    };

    const deploymentPath = path.join(__dirname, "..", "deployments");
    if (!fs.existsSync(deploymentPath)) {
        fs.mkdirSync(deploymentPath, { recursive: true });
    }

    fs.writeFileSync(
        path.join(deploymentPath, `${network.name}-${network.chainId}.json`),
        JSON.stringify(deploymentInfo, null, 2)
    );

    console.log(`💾 Deployment info saved to deployments/${network.name}-${network.chainId}.json`);
    console.log();
    console.log("✨ Deployment complete!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("Deployment failed:", error);
        process.exit(1);
    });
