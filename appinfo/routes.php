<?php

declare(strict_types=1);

return [
	'routes' => [
		['name' => 'page#index', 'url' => '/', 'verb' => 'GET'],
		['name' => 'settings#update', 'url' => '/settings/{key}', 'verb' => 'PUT'],
	],
];
