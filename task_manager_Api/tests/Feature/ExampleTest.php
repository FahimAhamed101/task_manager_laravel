<?php

test('the dashboard loads', function () {
    $response = $this->get('/');

    $response
        ->assertStatus(200)
        ->assertSeeText('Task command center');
});
