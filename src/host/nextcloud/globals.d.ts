/** The subset of Nextcloud's page globals that Source relies on. */
declare const OC: {
	requestToken: string
	getCurrentUser(): { uid: string; displayName: string } | null
	generateUrl(url: string): string
}
