/**
 * Pinata IPFS Upload Script
 * 
 * Uploads campaign images and metadata to IPFS via Pinata
 * 
 * Usage:
 * node scripts/pinata-upload.js --file path/to/image.jpg --name "Campaign Title"
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pinataSDK = require('@pinata/sdk');

// Initialize Pinata SDK
const pinata = pinataSDK(process.env.PINATA_API_KEY, process.env.PINATA_SECRET_KEY);

/**
 * Upload file to IPFS via Pinata
 * @param {string} filePath - Path to the file to upload
 * @param {string} campaignName - Name of the campaign
 * @param {Object} metadata - Additional metadata
 * @returns {Promise<string>} IPFS CID
 */
async function uploadToIPFS(filePath, campaignName, metadata = {}) {
    try {
        console.log(`Uploading ${filePath} to IPFS...`);
        
        // Check if file exists
        if (!fs.existsSync(filePath)) {
            throw new Error(`File not found: ${filePath}`);
        }
        
        // Prepare metadata
        const pinataMetadata = {
            name: campaignName,
            keyvalues: {
                type: 'campaign_image',
                uploadedAt: new Date().toISOString(),
                ...metadata
            }
        };
        
        // Upload file
        const result = await pinata.pinFileToIPFS(fs.createReadStream(filePath), {
            pinataMetadata: pinataMetadata,
            pinataOptions: {
                cidVersion: 0
            }
        });
        
        console.log(`✅ File uploaded successfully!`);
        console.log(`IPFS CID: ${result.IpfsHash}`);
        console.log(`IPFS URL: https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`);
        
        return result.IpfsHash;
        
    } catch (error) {
        console.error('❌ Upload failed:', error.message);
        throw error;
    }
}

/**
 * Upload campaign metadata as JSON to IPFS
 * @param {Object} campaignData - Campaign metadata
 * @returns {Promise<string>} IPFS CID
 */
async function uploadMetadata(campaignData) {
    try {
        console.log('Uploading campaign metadata to IPFS...');
        
        // Create temporary JSON file
        const tempPath = path.join(__dirname, '..', 'temp_metadata.json');
        fs.writeFileSync(tempPath, JSON.stringify(campaignData, null, 2));
        
        const result = await pinata.pinFileToIPFS(fs.createReadStream(tempPath), {
            pinataMetadata: {
                name: `${campaignData.title}_metadata`,
                keyvalues: {
                    type: 'campaign_metadata',
                    uploadedAt: new Date().toISOString()
                }
            },
            pinataOptions: {
                cidVersion: 0
            }
        });
        
        // Clean up temp file
        fs.unlinkSync(tempPath);
        
        console.log(`✅ Metadata uploaded successfully!`);
        console.log(`Metadata CID: ${result.IpfsHash}`);
        
        return result.IpfsHash;
        
    } catch (error) {
        console.error('❌ Metadata upload failed:', error.message);
        throw error;
    }
}

/**
 * Create complete campaign package (image + metadata)
 * @param {string} imagePath - Path to campaign image
 * @param {Object} campaignInfo - Campaign information
 * @returns {Promise<Object>} Object with imageCID and metadataCID
 */
async function createCampaignPackage(imagePath, campaignInfo) {
    try {
        console.log('📦 Creating campaign package...');
        
        // Upload image
        const imageCID = await uploadToIPFS(
            imagePath,
            campaignInfo.title,
            { campaignId: campaignInfo.id }
        );
        
        // Create metadata object
        const metadata = {
            title: campaignInfo.title,
            description: campaignInfo.description,
            goal: campaignInfo.goal,
            duration: campaignInfo.duration,
            image: `ipfs://${imageCID}`,
            createdAt: new Date().toISOString(),
            creator: campaignInfo.creator
        };
        
        // Upload metadata
        const metadataCID = await uploadMetadata(metadata);
        
        return {
            imageCID,
            metadataCID,
            imageIPFS: `ipfs://${imageCID}`,
            metadataIPFS: `ipfs://${metadataCID}`,
            gatewayImage: `https://gateway.pinata.cloud/ipfs/${imageCID}`,
            gatewayMetadata: `https://gateway.pinata.cloud/ipfs/${metadataCID}`
        };
        
    } catch (error) {
        console.error('❌ Package creation failed:', error.message);
        throw error;
    }
}

// Command line interface
async function main() {
    const args = process.argv.slice(2);
    
    // Check for required environment variables
    if (!process.env.PINATA_API_KEY || !process.env.PINATA_SECRET_KEY) {
        console.error('❌ Please set PINATA_API_KEY and PINATA_SECRET_KEY in .env file');
        process.exit(1);
    }
    
    // Simple argument parsing
    const fileIndex = args.indexOf('--file');
    const nameIndex = args.indexOf('--name');
    
    if (fileIndex === -1 || nameIndex === -1) {
        console.log('Usage: node pinata-upload.js --file <path> --name <campaign_name>');
        console.log('Example: node pinata-upload.js --file ./campaign.jpg --name "Blockchain Course"');
        process.exit(1);
    }
    
    const filePath = args[fileIndex + 1];
    const campaignName = args[nameIndex + 1];
    
    if (!filePath || !campaignName) {
        console.error('❌ Both file path and campaign name are required');
        process.exit(1);
    }
    
    try {
        const cid = await uploadToIPFS(filePath, campaignName);
        console.log('\n🎉 Upload complete!');
        console.log(`Use this CID in your campaign: ${cid}`);
    } catch (error) {
        process.exit(1);
    }
}

// Export functions for use in other scripts
module.exports = {
    uploadToIPFS,
    uploadMetadata,
    createCampaignPackage
};

// Run if called directly
if (require.main === module) {
    main();
}