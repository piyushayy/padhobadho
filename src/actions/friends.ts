"use server"

export async function getFollowingUserIds(): Promise<string[]> { return [] }
export async function toggleFollowUser(_targetUserId: string) { return { success: false, isFollowing: false } }
export async function getFriendLeaderboard() { return { friends: [], followingIds: [] } }
