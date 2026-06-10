export type ChallengeGift = {
	key: string;
	label: string;
	emoji: string;
	description: string;
};

/** Self-reward options the user can pick when completing a challenge. */
export const CHALLENGE_GIFTS: ChallengeGift[] = [
	{ key: 'coffee', label: 'Coffee break', emoji: '☕', description: 'Treat yourself to a great coffee.' },
	{ key: 'walk', label: 'Walk outside', emoji: '🚶', description: 'A refreshing 20-minute walk.' },
	{ key: 'game', label: 'Game time', emoji: '🎮', description: '30 minutes of guilt-free gaming.' },
	{ key: 'snack', label: 'Favorite snack', emoji: '🍫', description: 'Enjoy your go-to snack.' },
	{ key: 'nap', label: 'Power nap', emoji: '😴', description: 'A short rest to recharge.' },
	{ key: 'music', label: 'Music session', emoji: '🎧', description: 'Listen to an album you love.' },
	{ key: 'movie', label: 'Episode or movie', emoji: '🎬', description: 'One episode or a short film.' },
	{ key: 'shopping', label: 'Small purchase', emoji: '🛍️', description: 'Buy something small you wanted.' },
	{ key: 'social', label: 'Call a friend', emoji: '📞', description: 'Catch up with someone you miss.' },
	{ key: 'stretch', label: 'Stretch & relax', emoji: '🧘', description: 'Yoga or stretching session.' },
];

export function getChallengeGift(key: string): ChallengeGift | undefined {
	return CHALLENGE_GIFTS.find((gift) => gift.key === key);
}
