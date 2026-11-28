<?php

declare(strict_types=1);

namespace OCA\Source\Settings;

use OCA\Source\AppInfo\Application;
use OCP\IURLGenerator;
use OCP\Settings\IIconSection;

class PersonalSection implements IIconSection {
	public const ID = 'source';

	public function __construct(
		private IURLGenerator $urlGenerator,
	) {
	}

	public function getID(): string {
		return self::ID;
	}

	public function getName(): string {
		return 'Source';
	}

	public function getPriority(): int {
		return 80;
	}

	public function getIcon(): string {
		// app.svg follows the text colour, as the sections around it do.
		return $this->urlGenerator->imagePath(Application::APP_ID, 'app.svg');
	}
}
