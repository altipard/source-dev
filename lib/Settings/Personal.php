<?php

declare(strict_types=1);

namespace OCA\Source\Settings;

use OCA\Source\AppInfo\Application;
use OCA\Source\Controller\SettingsController;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\AppFramework\Services\IInitialState;
use OCP\IConfig;
use OCP\Settings\ISettings;
use OCP\Util;

/**
 * The editor's options live where Nextcloud keeps every personal setting,
 * under Personal settings > Source. See docs/ui.md, Einstellungen.
 */
class Personal implements ISettings {
	public function __construct(
		private IInitialState $initialState,
		private IConfig $config,
		private ?string $userId,
	) {
	}

	public function getForm(): TemplateResponse {
		Util::addScript(Application::APP_ID, 'settings');
		Util::addStyle(Application::APP_ID, 'settings');
		if ($this->userId !== null) {
			$this->initialState->provideInitialState('settings', SettingsController::read($this->config, $this->userId));
		}
		return new TemplateResponse(Application::APP_ID, 'settings-personal', [], '');
	}

	public function getSection(): string {
		return PersonalSection::ID;
	}

	public function getPriority(): int {
		return 50;
	}
}
