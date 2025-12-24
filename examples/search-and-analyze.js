const { Client } = require('../dist/index');

async function main() {
    const client = new Client();

    try {
        await client.login({
            authInfo1: 'your_username_or_email',
            password: 'your_password',
            cookiesFile: 'cookies.json'
        });

        console.log('✅ Successfully logged in!');

        // Search for tweets about a trending topic
        const searchQuery = 'artificial intelligence';
        const tweets = await client.searchTweets(searchQuery, {
            type: 'Latest',
            count: 50
        });

        console.log(`\n📊 Analysis of ${tweets.length} tweets about "${searchQuery}":`);

        // Analyze engagement
        const totalLikes = tweets.reduce((sum, tweet) => sum + tweet.likeCount, 0);
        const totalRetweets = tweets.reduce((sum, tweet) => sum + tweet.retweetCount, 0);
        const totalReplies = tweets.reduce((sum, tweet) => sum + tweet.replyCount, 0);

        console.log(`\n📈 Engagement Stats:`);
        console.log(`Total Likes: ${totalLikes.toLocaleString()}`);
        console.log(`Total Retweets: ${totalRetweets.toLocaleString()}`);
        console.log(`Total Replies: ${totalReplies.toLocaleString()}`);
        console.log(`Average Likes per Tweet: ${Math.round(totalLikes / tweets.length)}`);

        // Find most popular tweet
        const mostLiked = tweets.reduce((prev, current) =>
            prev.likeCount > current.likeCount ? prev : current
        );

        console.log(`\n🔥 Most Popular Tweet:`);
        console.log(`@${mostLiked.user.screenName}: ${mostLiked.displayText}`);
        console.log(`👍 ${mostLiked.likeCount} likes | 🔄 ${mostLiked.retweetCount} retweets`);
        console.log(`🔗 ${mostLiked.url}`);

        // Analyze hashtags
        const allHashtags = tweets.flatMap(tweet => tweet.hashtags);
        const hashtagCounts = {};
        allHashtags.forEach(tag => {
            hashtagCounts[tag] = (hashtagCounts[tag] || 0) + 1;
        });

        const topHashtags = Object.entries(hashtagCounts)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 10);

        console.log(`\n🏷️ Top Hashtags:`);
        topHashtags.forEach(([tag, count], index) => {
            console.log(`${index + 1}. #${tag} (${count} times)`);
        });

        // Analyze user activity
        const userTweetCounts = {};
        tweets.forEach(tweet => {
            const username = tweet.user.screenName;
            userTweetCounts[username] = (userTweetCounts[username] || 0) + 1;
        });

        const mostActiveUsers = Object.entries(userTweetCounts)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5);

        console.log(`\n👥 Most Active Users:`);
        mostActiveUsers.forEach(([username, count], index) => {
            console.log(`${index + 1}. @${username} (${count} tweets)`);
        });

    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

main();