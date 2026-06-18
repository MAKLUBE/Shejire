You are working in an existing Nuxt project called `shejire2`.

Goal: build Backend API Endpoints V1 for Shejire 2.0 Telegram Mini App.

I already have these working endpoints:

* GET /api/health
* GET /api/relatives/:id
* GET /api/relatives?user_id=1
* GET /api/relatives?user_id=1&jurt_type=oz_jurt
* GET /api/tree?user_id=1
* GET /api/tree?user_id=1&jurt_type=oz_jurt
* GET /api/cards?user_id=1
* GET /api/relative-relations?user_id=1
* POST /api/auth/telegram
* POST /api/relatives
* POST /api/relatives/:id/photo
* POST /api/relatives/:id/mark-contacted
* POST /api/relative-relations
* PATCH /api/relatives/:id
* DELETE /api/relatives/:id
* DELETE /api/relative-relations/:id

Now add two new backend endpoints:

1. GET /api/home?user_id=1
2. GET /api/relatives/grouped?user_id=1

Important:

* Backend only.
* Do not implement UI now.
* Do not modify existing endpoints.
* Do not break any current API routes.
* Do not create new tables.
* Use existing tables only:

  * users
  * relatives
* Cards/reminders are generated from relatives, not stored in DB.
* Use schema/init.sql as the source of truth.
* Keep code clean and beginner-friendly.

Important Nuxt route note:

* Create /api/relatives/grouped as a static route.
* File should be:
  server/api/relatives/grouped.get.ts
* Do not let /api/relatives/grouped conflict with /api/relatives/[id].get.ts.
* Keep GET /api/relatives/:id working.

============================================================
ENDPOINT 1: GET /api/home?user_id=1
===================================

Create a new backend endpoint for the Home dashboard screen.

File:
server/api/home.get.ts

Endpoint:
GET /api/home?user_id=1

Purpose:
This endpoint should aggregate all data needed for the main Home screen.

Use existing tables:

* users
* relatives

Do not modify existing endpoints.
Do not break any current API routes.
Do not create new tables.

Requirements:

1. Validate query params:

* user_id is required
* if user_id is missing, return 400
* if user_id is invalid, return 400
* if user does not exist, return 404

2. Return user info from users table:

* id
* telegram_id
* first_name
* last_name
* username
* photo_url
* gender

3. Return stats:

* total_relatives
* oz_jurt
* nagashy_jurt
* kaiyn_jurt

Stats should count relatives from the relatives table by user_id.

4. Return branches array for the “Мои ветви” section.

Branches:

* nagashy_jurt = Нағашы жұрт
* oz_jurt = Өз жұрт
* kaiyn_jurt = Қайын жұрт

Each branch object should include:

* jurt_type
* label
* count

5. Return reminders for the “Напоминания” section.

A) overdue_contacts

This is for the “Давно не общались” card.

Only include relatives where:

* is_alive = true

A relative is overdue if:

* last_contact_at is null
  OR
* last_contact_at + contact_frequency_days is earlier than now()

Return max 5 relatives.

Each overdue contact should include:

* id
* full_name
* relation_label
* gender
* photo_path
* last_contact_at
* contact_frequency_days
* days_since_contact

Sorting:

* relatives with last_contact_at null should come first
* then sort by oldest last_contact_at first

If last_contact_at is null, days_since_contact can be null.

B) upcoming_birthdays

This is for the “Скоро день рождения” card.

Only include relatives where:

* is_alive = true

A relative has an upcoming birthday if:

* birth_date is not null
* birthday is within the next 30 days
* ignore the birth year when checking the next birthday

Return max 5 relatives.

Each upcoming birthday should include:

* id
* full_name
* relation_label
* gender
* photo_path
* birth_date
* days_until_birthday
* age_turning

Sort by nearest birthday first.

6. Return daily_word block.

For now this can be static:

{
"title": "Доброе слово",
"text": "Кто соединяет родственные связи, того соединяет Аллах.",
"source": "Хадис, Бухари"
}

Expected response example:

{
"user": {
"id": 1,
"telegram_id": 123456789,
"first_name": "Rassul",
"last_name": "Sakenov",
"username": "rassul",
"photo_url": null,
"gender": "male"
},
"stats": {
"total_relatives": 128,
"oz_jurt": 50,
"nagashy_jurt": 42,
"kaiyn_jurt": 36
},
"branches": [
{
"jurt_type": "nagashy_jurt",
"label": "Нағашы жұрт",
"count": 42
},
{
"jurt_type": "oz_jurt",
"label": "Өз жұрт",
"count": 50
},
{
"jurt_type": "kaiyn_jurt",
"label": "Қайын жұрт",
"count": 36
}
],
"reminders": {
"overdue_contacts": [
{
"id": "relative-uuid",
"full_name": "Апа",
"relation_label": "Апа",
"gender": "female",
"photo_path": "user_1/relative_uuid/avatar.jpg",
"last_contact_at": "2026-05-01T10:00:00Z",
"contact_frequency_days": 30,
"days_since_contact": 47
}
],
"upcoming_birthdays": [
{
"id": "relative-uuid",
"full_name": "Айгерім",
"relation_label": "Қарындас",
"gender": "female",
"photo_path": "user_1/relative_uuid/avatar.jpg",
"birth_date": "2001-06-22",
"days_until_birthday": 5,
"age_turning": 25
}
]
},
"daily_word": {
"title": "Доброе слово",
"text": "Кто соединяет родственные связи, того соединяет Аллах.",
"source": "Хадис, Бухари"
}
}

Test:
GET /api/home?user_id=1

Expected result:
The response should return user info, stats, branches, reminders, and daily_word.

============================================================
ENDPOINT 2: GET /api/relatives/grouped?user_id=1
================================================

Create a new backend endpoint for the “Родные / Groups” screen.

File:
server/api/relatives/grouped.get.ts

Endpoint:
GET /api/relatives/grouped?user_id=1

Purpose:
This endpoint should return relatives grouped by jurt_type for the relatives screen shown in the design.

Use existing tables:

* users
* relatives

Do not modify existing endpoints.
Do not create new tables.

Requirements:

1. Validate query params:

* user_id is required
* if user_id is missing or invalid, return 400
* if user does not exist, return 404

2. Return grouped relatives by jurt_type.

Groups:

* oz_jurt = Өз жұрт
* nagashy_jurt = Нағашы жұрт
* kaiyn_jurt = Қайын жұрт

Each group should include:

* jurt_type
* label
* count
* relatives array

3. Each relative object should include:

* id
* full_name
* relation_to_user
* relation_label
* gender
* photo_path
* phone
* telegram_username
* instagram_username
* last_contact_at
* last_contact_type
* contact_frequency_days
* birth_date
* is_alive
* death_date
* notes

4. Sorting:

Groups should be returned in this order:

1. oz_jurt
2. nagashy_jurt
3. kaiyn_jurt

Relatives inside each group should be sorted by created_at ascending or full_name ascending.

5. Response example:

{
"groups": [
{
"jurt_type": "oz_jurt",
"label": "Өз жұрт",
"count": 12,
"relatives": [
{
"id": "relative-uuid",
"full_name": "Ата — Нурлан",
"relation_to_user": "grandfather",
"relation_label": "Ата",
"gender": "male",
"photo_path": "user_1/relative_uuid/avatar.jpg",
"phone": "+77771234567",
"telegram_username": "ata_test",
"instagram_username": null,
"last_contact_at": "2026-06-17T10:00:00Z",
"last_contact_type": "call",
"contact_frequency_days": 30,
"birth_date": "1950-05-12",
"is_alive": true,
"death_date": null,
"notes": null
}
]
},
{
"jurt_type": "nagashy_jurt",
"label": "Нағашы жұрт",
"count": 8,
"relatives": []
},
{
"jurt_type": "kaiyn_jurt",
"label": "Қайын жұрт",
"count": 6,
"relatives": []
}
]
}

6. This endpoint will be used by the frontend for:

* collapsible jurt sections
* showing group counts
* showing relative cards
* call button
* more actions button
* add relative button

7. Keep existing endpoints working:

* GET /api/relatives?user_id=1
* GET /api/relatives?user_id=1&jurt_type=oz_jurt
* GET /api/tree?user_id=1
* GET /api/cards?user_id=1

Test:
GET /api/relatives/grouped?user_id=1

Expected result:
The response should return all relatives grouped into Өз жұрт, Нағашы жұрт, and Қайын жұрт.

============================================================
AFTER IMPLEMENTATION
====================

After implementation, summarize:

* files created
* endpoints added
* how to test both endpoints
* any skipped or unfinished parts

Do not touch frontend UI in this task.

12. Do not implement yet

Do not implement:

* audio import
* AI parsing
* invite links
* family shared accounts
* family suggestions
* big social features
* separate reminders table
* separate interactions table
* separate home_cards table

13. After implementation

Please summarize:

* files created
* endpoints created
* how to test
* any skipped or unfinished parts




