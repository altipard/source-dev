<?php

declare(strict_types=1);

namespace OCA\Source\Controller;

use OCA\Source\AppInfo\Application;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\ContentSecurityPolicy;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\IRequest;
use OCP\IURLGenerator;

class PageController extends Controller {
	public function __construct(
		IRequest $request,
		private IURLGenerator $urlGenerator,
	) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	#[NoCSRFRequired]
	public function index(): TemplateResponse {
		$response = new TemplateResponse(Application::APP_ID, 'index', [
			'mainScript' => $this->urlGenerator->linkTo(Application::APP_ID, 'js/main.js'),
		]);

		// Without this, worker-src falls back to script-src, which carries only a
		// nonce — blocking every worker, same-origin ones included.
		// See docs/milestone-1-spike.md.
		$csp = new ContentSecurityPolicy();
		$csp->addAllowedWorkerSrcDomain("'self'");
		$response->setContentSecurityPolicy($csp);

		return $response;
	}
}
