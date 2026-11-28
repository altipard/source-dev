<?php

declare(strict_types=1);

namespace OCA\Source\Controller;

use OCA\Source\AppInfo\Application;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\ContentSecurityPolicy;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\AppFramework\Services\IInitialState;
use OCP\IConfig;
use OCP\IRequest;
use OCP\Util;

class PageController extends Controller {
	public function __construct(
		IRequest $request,
		private IInitialState $initialState,
		private IConfig $config,
		private ?string $userId,
	) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	#[NoCSRFRequired]
	public function index(): TemplateResponse {
		// Resolves to main.mjs, which Nextcloud emits as type="module".
		// See docs/milestone-1-spike.md, Nachtrag zu Befund 3.
		Util::addScript(Application::APP_ID, 'main');
		Util::addStyle(Application::APP_ID, 'main');

		// With the page, not fetched afterwards: the editor would otherwise
		// show the default theme first and then switch.
		if ($this->userId !== null) {
			$this->initialState->provideInitialState('settings', SettingsController::read($this->config, $this->userId));
		}

		$response = new TemplateResponse(Application::APP_ID, 'index');

		// Without this, worker-src falls back to script-src, which carries only a
		// nonce — blocking every worker, same-origin ones included.
		// See docs/milestone-1-spike.md, Befund 1.
		$csp = new ContentSecurityPolicy();
		$csp->addAllowedWorkerSrcDomain("'self'");
		$response->setContentSecurityPolicy($csp);

		return $response;
	}
}
