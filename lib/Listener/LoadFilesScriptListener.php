<?php

declare(strict_types=1);

namespace OCA\Source\Listener;

use OCA\Files\Event\LoadAdditionalScriptsEvent;
use OCA\Source\AppInfo\Application;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\Util;

/**
 * Adds Source to the file list. Deliberately a separate bundle: this runs on
 * every file list, the editor does not belong there.
 *
 * @implements IEventListener<Event>
 */
class LoadFilesScriptListener implements IEventListener {
	public function handle(Event $event): void {
		if (!$event instanceof LoadAdditionalScriptsEvent) {
			return;
		}

		Util::addScript(Application::APP_ID, 'files');
	}
}
