<?php

declare(strict_types=1);

namespace OCA\Source\Controller;

use OCA\Source\AppInfo\Application;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IConfig;
use OCP\IRequest;

class SettingsController extends Controller {
	/**
	 * Checked for shape, not against the theme list: that list lives in the
	 * frontend, which falls back for an id it does not know. See docs/theme.md.
	 */
	public const KEYS = [
		'theme' => '/^[a-z0-9-]{1,40}$/',
	];

	public function __construct(
		IRequest $request,
		private IConfig $config,
		private ?string $userId,
	) {
		parent::__construct(Application::APP_ID, $request);
	}

	/** Every key with its stored value, empty where nothing was chosen. */
	public static function read(IConfig $config, string $userId): array {
		$settings = [];
		foreach (array_keys(self::KEYS) as $key) {
			$settings[$key] = $config->getUserValue($userId, Application::APP_ID, $key, '');
		}
		return $settings;
	}

	#[NoAdminRequired]
	public function update(string $key, string $value = ''): JSONResponse {
		$pattern = self::KEYS[$key] ?? null;
		if ($this->userId === null || $pattern === null || preg_match($pattern, $value) !== 1) {
			return new JSONResponse(['message' => 'Unknown setting or value'], Http::STATUS_BAD_REQUEST);
		}

		// IUserConfig replaces this from Nextcloud 33 on; 30 and 31 lack it.
		$this->config->setUserValue($this->userId, Application::APP_ID, $key, $value);
		return new JSONResponse(['value' => $value]);
	}
}
