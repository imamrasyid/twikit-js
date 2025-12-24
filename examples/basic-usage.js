const { Client } = require('../dist/index');

async function main() {
    // Initialize client
    const client = new Client({
        language: 'en-US'
    });

    try {
        // Login to Twitter
        await client.login({
            authInfo1: 'your_username_or_email',
            authInfo2: 'your_email', // optional if username provided
            password: 'your_password',
            cookiesFile: 'cookies.json' // optional, for session persistence
        });

        console.log('✅ Successfully logged in!');

        // Search for tweets
        const tweets = await client.searchTweets('javascript', {
            type: 'Latest',
            count: 10
        });

        console.log(`\n📱 Found ${tweets.length} tweets:`);
        tweets.forEach((tweet, index) => {
            console.log(`${index + 1}. @${tweet.user.screenName}: ${tweet.displayText}`);
            console.log(`   👍 ${tweet.likeCount} | 🔄 ${tweet.retweetCount} | 💬 ${tweet.replyCount}`);
            console.log(`   🔗 ${tweet.url}\n`);
        });

        // Get user information
        const user = await client.getUserByScreenName('twitter');
        console.log(`\n👤 User Info:`);
        console.log(`Name: ${user.name}`);
        console.log(`Screen Name: @${user.screenName}`);
        console.log(`Followers: ${user.formattedFollowersCount}`);
        console.log(`Following: ${user.formattedFollowingCount}`);
        console.log(`Tweets: ${user.formattedTweetsCount}`);
        console.log(`Verified: ${user.verified ? '✅' : '❌'}`);
        console.log(`Joined: ${user.joinDate}`);

        // Create a tweet (uncomment to use)
        /*
        const newTweet = await client.createTweet({
          text: 'Hello from Twikit-JS! 🚀 #nodejs #twitter'
        });
        console.log(`\n✨ Created tweet: ${newTweet.url}`);
        */

    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

main();