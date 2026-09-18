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
		// Bewusst kein Util::addScript: das erzeugt ein klassisches Script-Tag.
		// Monaco 0.56 braucht ein ES-Modul, siehe Begruendung im Template.
		$response = new TemplateResponse(Application::APP_ID, 'index', [
			'mainScript' => $this->urlGenerator->linkTo(Application::APP_ID, 'js/main.js'),
		]);

		// Der Kern des Spikes.
		//
		// Nextcloud sendet standardmaessig kein worker-src. Nach CSP-3 faellt
		// die Direktive dann auf child-src und weiter auf script-src zurueck —
		// und script-src enthaelt hier nur einen Nonce. Ein Nonce laesst sich
		// aber nicht auf new Worker(url) anwenden, Nonces gelten nur fuer
		// Script-Elemente. Ohne die folgende Zeile waere jeder Worker
		// blockiert, auch ein gleich-origin geladener.
		//
		// 'self' genuegt: die Worker liegen als echte Dateien im
		// App-Verzeichnis. blob: wird bewusst NICHT angefordert.
		$csp = new ContentSecurityPolicy();
		$csp->addAllowedWorkerSrcDomain("'self'");
		$response->setContentSecurityPolicy($csp);

		return $response;
	}
}
