const { Client, Topic } = require('../dist/index');

async function demonstrateAllFeatures() {
    console.log('🚀 Demonstrating Complete Twikit-JS Features (1:1 with Python)\n');

    const client = new Client({
        language: 'en-US'
    });

    try {
        // Login
        await client.login({
            authInfo1: 'your_username_or_email',
            authInfo2: 'your_email', // optional
            password: 'your_password',
            cookiesFile: 'cookies.json'
        });

        console.log('✅ Successfully logged in!');

        // Get current user
        const currentUser = await client.user();
        console.log(`\n👤 Current User: @${currentUser.screenName} (${currentUser.name})`);

        // === TWEET OPERATIONS ===
        console.log('\n📱 TWEET OPERATIONS:');

        // Search tweets
        const tweets = await client.searchTweets('javascript', {
            type: 'Latest',
            count: 5
        });
        console.log(`Found ${tweets.length} tweets about JavaScript`);

        if (tweets.length > 0) {
            const tweet = tweets[0];
            console.log(`\n📝 Sample Tweet: @${tweet.user.screenName}: ${tweet.displayText}`);

            // Tweet interactions (uncomment to use)
            /*
            await tweet.favorite();        // Like tweet
            console.log('✅ Liked tweet');
            
            await tweet.retweet();         // Retweet
            console.log('✅ Retweeted');
            
            await tweet.bookmark();        // Bookmark
            console.log('✅ Bookmarked');
            
            // Reply to tweet
            const reply = await tweet.reply('Great post! 👍');
            console.log(`✅ Replied: ${reply.url}`);
            
            // Get who liked/retweeted
            const likers = await tweet.getFavoriters(10);
            console.log(`👍 ${likers.length} users liked this tweet`);
            
            const retweeters = await tweet.getRetweeters(10);
            console.log(`🔄 ${retweeters.length} users retweeted this tweet`);
            */
        }

        // Create a new tweet
        /*
        const newTweet = await client.createTweet({
          text: 'Testing Twikit-JS complete features! 🚀 #nodejs #twitter'
        });
        console.log(`✅ Created tweet: ${newTweet.url}`);
        */

        // === USER OPERATIONS ===
        console.log('\n👥 USER OPERATIONS:');

        // Get user by screen name
        const user = await client.getUserByScreenName('twitter');
        console.log(`\n📊 User Info: @${user.screenName}`);
        console.log(`  Name: ${user.name}`);
        console.log(`  Followers: ${user.formattedFollowersCount}`);
        console.log(`  Following: ${user.formattedFollowingCount}`);
        console.log(`  Verified: ${user.verified ? '✅' : '❌'}`);
        console.log(`  Blue Verified: ${user.isBlueVerified ? '✅' : '❌'}`);
        console.log(`  Can DM: ${user.canDm ? '✅' : '❌'}`);

        // Get user tweets
        const userTweets = await user.getTweets('Tweets', 5);
        console.log(`\n📝 User has ${userTweets.length} recent tweets`);

        // User interactions (uncomment to use)
        /*
        await user.follow();           // Follow user
        console.log('✅ Followed user');
        
        await user.unfollow();         // Unfollow user
        console.log('✅ Unfollowed user');
        
        // Get followers/following
        const followers = await user.getFollowers(10);
        console.log(`👥 User has ${followers.length} followers (showing 10)`);
        
        const following = await user.getFollowing(10);
        console.log(`👥 User follows ${following.length} users (showing 10)`);
        
        // Send DM
        const message = await user.sendDm('Hello from Twikit-JS!');
        console.log(`✅ Sent DM: ${message.id}`);
        
        // Get DM history
        const dmHistory = await user.getDmHistory();
        console.log(`💬 DM history: ${dmHistory.length} messages`);
        */

        // === MEDIA OPERATIONS ===
        console.log('\n🖼️ MEDIA OPERATIONS:');

        // Upload media (uncomment to use)
        /*
        const mediaId = await client.uploadMedia('./sample-image.jpg', {
          mediaType: 'image',
          altText: 'Sample image uploaded via Twikit-JS'
        });
        console.log(`✅ Uploaded media: ${mediaId}`);
        
        // Create tweet with media
        const mediaTweet = await client.createTweet({
          text: 'Check out this image! 📸',
          mediaIds: [mediaId]
        });
        console.log(`✅ Created tweet with media: ${mediaTweet.url}`);
        */

        // === STREAMING (Real-time) ===
        console.log('\n🔴 STREAMING OPERATIONS:');

        // Set up streaming (uncomment to use)
        /*
        const userId = await client.userId();
        const topics = new Set([
          Topic.dmUpdate(`${userId}-${user.id}`),  // DM updates
          Topic.tweetEngagement('tweet_id_here'),   // Tweet engagement updates
          Topic.userUpdate(userId)                  // User updates
        ]);
        
        const streamingSession = await client.getStreamingSession(topics);
        console.log('✅ Streaming session started');
        
        // Listen for real-time updates
        streamingSession.on('message', (topic, payload) => {
          console.log(`📡 Received ${topic}:`, payload);
        });
        
        // Auto-reconnect on disconnect
        streamingSession.on('reconnecting', (attempt) => {
          console.log(`🔄 Reconnecting... (attempt ${attempt})`);
        });
        
        // Listen for 10 seconds then disconnect
        setTimeout(() => {
          streamingSession.disconnect();
          console.log('✅ Streaming session ended');
        }, 10000);
        */

        // === ADVANCED FEATURES ===
        console.log('\n⚡ ADVANCED FEATURES:');

        // Get tweet by ID
        /*
        const specificTweet = await client.getTweetById('tweet_id_here');
        console.log(`📝 Retrieved specific tweet: ${specificTweet.text}`);
        */

        // Search users
        /*
        const users = await client.searchUsers('nodejs developers');
        console.log(`👥 Found ${users.length} users`);
        */

        // Get trends
        /*
        const trends = await client.getTrends();
        console.log(`📈 Current trends: ${trends.length}`);
        trends.slice(0, 5).forEach((trend, i) => {
          console.log(`  ${i + 1}. ${trend.name} (${trend.formattedVolume})`);
        });
        */

        // Bookmarks management
        /*
        const bookmarks = await client.getBookmarks();
        console.log(`🔖 You have ${bookmarks.length} bookmarks`);
        */

        // Lists management
        /*
        const lists = await client.getLists();
        console.log(`📋 You have ${lists.length} lists`);
        */

        // Communities
        /*
        const communities = await client.getCommunities();
        console.log(`🏘️ You're in ${communities.length} communities`);
        */

        // Notifications
        /*
        const notifications = await client.getNotifications('All', 10);
        console.log(`🔔 You have ${notifications.length} notifications`);
        */

        console.log('\n🎉 All features demonstrated successfully!');
        console.log('\n📝 Note: Many features are commented out to prevent accidental actions.');
        console.log('Uncomment the features you want to test with your real account.');

    } catch (error) {
        console.error('❌ Error:', error.message);
        if (error.name === 'RateLimitError') {
            console.log('⏰ Rate limited. Please wait before trying again.');
        } else if (error.name === 'AuthenticationError') {
            console.log('🔐 Authentication failed. Please check your credentials.');
        }
    }
}

// Helper function to demonstrate async iteration
async function demonstrateAsyncIteration() {
    console.log('\n🔄 ASYNC ITERATION EXAMPLE:');

    const client = new Client();
    // Login first...

    /*
    // Async iteration over streaming data
    const topics = new Set([Topic.dmUpdate('conversation_id')]);
    const streamingSession = await client.getStreamingSession(topics);
    
    // Use async iteration (like Python's async for)
    for await (const [topic, payload] of streamingSession) {
      console.log(`📡 ${topic}:`, payload);
      
      // Break after 5 messages for demo
      if (++messageCount >= 5) break;
    }
    */
}

// Run the demonstration
demonstrateAllFeatures();