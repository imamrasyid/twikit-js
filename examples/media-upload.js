const { Client } = require('../dist/index');
const path = require('path');

async function main() {
    const client = new Client();

    try {
        // Login
        await client.login({
            authInfo1: 'your_username_or_email',
            password: 'your_password',
            cookiesFile: 'cookies.json'
        });

        console.log('✅ Successfully logged in!');

        // Upload media file
        const imagePath = path.join(__dirname, 'sample-image.jpg');
        console.log(`📤 Uploading media: ${imagePath}`);

        const mediaId = await client.uploadMedia(imagePath, {
            mediaType: 'image',
            altText: 'A sample image uploaded via Twikit-JS'
        });

        console.log(`✅ Media uploaded successfully! Media ID: ${mediaId}`);

        // Create tweet with media
        const tweet = await client.createTweet({
            text: 'Check out this image uploaded with Twikit-JS! 📸 #nodejs #twitter',
            mediaIds: [mediaId]
        });

        console.log(`✨ Tweet with media created: ${tweet.url}`);

    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

main();