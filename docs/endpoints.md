# Shejire Backend API Endpoints

Base URL for local testing:

```text
http://localhost:3000
```

This backend uses the existing Supabase tables from `schema/init.sql`:

- `users`
- `relatives`
- `relative_relations`

There are no separate tables for cards, reminders, interactions, invites, or families. Cards and reminders are generated from `relatives`.

## Routing Note

Nuxt uses file-based server routing. There is no single central route file.

Examples:

```text
server/api/health.get.ts                  -> GET /api/health
server/api/auth/telegram.post.ts          -> POST /api/auth/telegram
server/api/relatives/index.get.ts         -> GET /api/relatives
server/api/relatives/[id].get.ts          -> GET /api/relatives/:id
server/api/relatives/grouped.get.ts       -> GET /api/relatives/grouped
```

The shared backend helpers are in:

```text
server/utils/supabase.ts
server/utils/api.ts
```

## Allowed Values

```text
gender:
male | female | unknown

jurt_type:
oz_jurt | nagashy_jurt | kaiyn_jurt

last_contact_type:
call | message | met | visited | coffee | other

relation_type:
parent_of | spouse_of | sibling_of
```

## Health

### GET /api/health

Checks whether the API is running.

Response:

```json
{
  "status": "ok",
  "message": "Shejire API is running"
}
```

## Auth

### POST /api/auth/telegram

Creates or finds a Telegram Mini App user.

For MVP, this endpoint does not verify Telegram `initData`, does not create a session, and does not set cookies. It simply returns the existing or newly created user.

Request body:

```json
{
  "telegram_id": 123456789,
  "first_name": "Rassul",
  "last_name": "Sakenov",
  "username": "rassul",
  "photo_url": null,
  "gender": "male"
}
```

Response:

```json
{
  "id": 1,
  "telegram_id": 123456789,
  "first_name": "Rassul",
  "last_name": "Sakenov",
  "username": "rassul",
  "photo_url": null,
  "gender": "male",
  "created_at": "2026-06-18T10:00:00.000Z"
}
```

## Home

### GET /api/home?user_id=1

Returns all data needed for the Home dashboard screen.

Query params:

```text
user_id required
```

Response:

```json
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
    "total_relatives": 2,
    "oz_jurt": 2,
    "nagashy_jurt": 0,
    "kaiyn_jurt": 0
  },
  "branches": [
    {
      "jurt_type": "nagashy_jurt",
      "label": "Нағашы жұрт",
      "count": 0
    },
    {
      "jurt_type": "oz_jurt",
      "label": "Өз жұрт",
      "count": 2
    },
    {
      "jurt_type": "kaiyn_jurt",
      "label": "Қайын жұрт",
      "count": 0
    }
  ],
  "reminders": {
    "overdue_contacts": [
      {
        "id": "relative-uuid",
        "full_name": "Ata",
        "relation_label": "Ата",
        "gender": "male",
        "photo_path": null,
        "last_contact_at": null,
        "contact_frequency_days": 30,
        "days_since_contact": null
      }
    ],
    "upcoming_birthdays": [
      {
        "id": "relative-uuid",
        "full_name": "Aigerim",
        "relation_label": "Қарындас",
        "gender": "female",
        "photo_path": null,
        "birth_date": "2001-06-22",
        "days_until_birthday": 4,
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
```

Errors:

```text
400 if user_id is missing or invalid
404 if user does not exist
500 for Supabase/server errors
```

## Relatives

### GET /api/relatives?user_id=1

Returns relatives belonging to one user.

Optional filter:

```text
GET /api/relatives?user_id=1&jurt_type=oz_jurt
```

Response:

```json
[
  {
    "id": "relative-uuid",
    "user_id": 1,
    "full_name": "Ata",
    "photo_path": null,
    "jurt_type": "oz_jurt",
    "relation_to_user": "grandfather",
    "relation_label": "Ата",
    "gender": "male",
    "birth_date": "1938-05-12",
    "is_alive": true,
    "death_date": null,
    "contact_frequency_days": 30,
    "last_contact_at": null,
    "last_contact_type": null,
    "phone": "+77771234567",
    "telegram_username": null,
    "instagram_username": null,
    "notes": null,
    "created_at": "2026-06-18T10:00:00.000Z",
    "updated_at": "2026-06-18T10:00:00.000Z"
  }
]
```

### GET /api/relatives/grouped?user_id=1

Returns relatives grouped by `jurt_type`.

Response:

```json
{
  "groups": [
    {
      "jurt_type": "oz_jurt",
      "label": "Өз жұрт",
      "count": 1,
      "relatives": [
        {
          "id": "relative-uuid",
          "full_name": "Ata",
          "relation_to_user": "grandfather",
          "relation_label": "Ата",
          "gender": "male",
          "photo_path": null,
          "phone": "+77771234567",
          "telegram_username": null,
          "instagram_username": null,
          "last_contact_at": null,
          "last_contact_type": null,
          "contact_frequency_days": 30,
          "birth_date": "1938-05-12",
          "is_alive": true,
          "death_date": null,
          "notes": null
        }
      ]
    },
    {
      "jurt_type": "nagashy_jurt",
      "label": "Нағашы жұрт",
      "count": 0,
      "relatives": []
    },
    {
      "jurt_type": "kaiyn_jurt",
      "label": "Қайын жұрт",
      "count": 0,
      "relatives": []
    }
  ]
}
```

### POST /api/relatives

Creates a new relative for a user.

Required fields:

```text
user_id
full_name
jurt_type
relation_to_user
```

Minimal request body:

```json
{
  "user_id": 1,
  "full_name": "Ata",
  "jurt_type": "oz_jurt",
  "relation_to_user": "grandfather"
}
```

Full request body:

```json
{
  "user_id": 1,
  "full_name": "Ata",
  "jurt_type": "oz_jurt",
  "relation_to_user": "grandfather",
  "relation_label": "Ата",
  "gender": "male",
  "birth_date": "1938-05-12",
  "is_alive": true,
  "death_date": null,
  "contact_frequency_days": 30,
  "last_contact_at": "2026-06-01T10:00:00Z",
  "last_contact_type": "call",
  "phone": "+77771234567",
  "telegram_username": "ata_test",
  "instagram_username": null,
  "notes": "Important family member"
}
```

Response:

```json
{
  "id": "relative-uuid",
  "user_id": 1,
  "full_name": "Ata",
  "photo_path": null,
  "jurt_type": "oz_jurt",
  "relation_to_user": "grandfather",
  "relation_label": "Ата",
  "gender": "male",
  "birth_date": "1938-05-12",
  "is_alive": true,
  "death_date": null,
  "contact_frequency_days": 30,
  "last_contact_at": "2026-06-01T10:00:00+00:00",
  "last_contact_type": "call",
  "phone": "+77771234567",
  "telegram_username": "ata_test",
  "instagram_username": null,
  "notes": "Important family member",
  "created_at": "2026-06-18T10:00:00.000Z",
  "updated_at": "2026-06-18T10:00:00.000Z"
}
```

### GET /api/relatives/:id

Returns one relative by UUID.

Response:

```json
{
  "id": "relative-uuid",
  "user_id": 1,
  "full_name": "Ata",
  "jurt_type": "oz_jurt",
  "relation_to_user": "grandfather",
  "relation_label": "Ата",
  "gender": "male"
}
```

### PATCH /api/relatives/:id

Updates only provided fields.

Request body:

```json
{
  "full_name": "Ata Updated",
  "notes": "Updated note",
  "contact_frequency_days": 14
}
```

Response:

```json
{
  "id": "relative-uuid",
  "full_name": "Ata Updated",
  "notes": "Updated note",
  "contact_frequency_days": 14
}
```

### DELETE /api/relatives/:id

Deletes a relative. Related rows from `relative_relations` are removed by database cascade.

Response:

```json
{
  "success": true
}
```

### POST /api/relatives/:id/mark-contacted

Updates contact info after the user marks a relative as contacted.

Request body:

```json
{
  "last_contact_type": "message"
}
```

Response:

```json
{
  "id": "relative-uuid",
  "last_contact_at": "2026-06-18T10:00:00.000Z",
  "last_contact_type": "message"
}
```

### POST /api/relatives/:id/photo

Uploads or updates a relative photo path.

Option 1: multipart form data:

```text
field name: file
```

Option 2: JSON body:

```json
{
  "photo_path": "user_1/relative_uuid/avatar.jpg"
}
```

Response:

```json
{
  "id": "relative-uuid",
  "photo_path": "user_1/relative_uuid/avatar.jpg"
}
```

## Relative Relations

### GET /api/relative-relations?user_id=1

Returns all tree relations for one user.

Response:

```json
[
  {
    "id": "relation-uuid",
    "user_id": 1,
    "source_relative_id": "uuid-of-ata",
    "target_relative_id": "uuid-of-ana",
    "relation_type": "parent_of",
    "created_at": "2026-06-18T10:00:00.000Z"
  }
]
```

### POST /api/relative-relations

Creates a relation between two relatives.

Request body:

```json
{
  "user_id": 1,
  "source_relative_id": "uuid-of-ata",
  "target_relative_id": "uuid-of-ana",
  "relation_type": "parent_of"
}
```

Response:

```json
{
  "id": "relation-uuid",
  "user_id": 1,
  "source_relative_id": "uuid-of-ata",
  "target_relative_id": "uuid-of-ana",
  "relation_type": "parent_of",
  "created_at": "2026-06-18T10:00:00.000Z"
}
```

### DELETE /api/relative-relations/:id

Deletes a tree relation.

Response:

```json
{
  "success": true
}
```

## Tree

### GET /api/tree?user_id=1

Returns relatives and relations for tree rendering.

Optional filter:

```text
GET /api/tree?user_id=1&jurt_type=oz_jurt
```

Response:

```json
{
  "relatives": [
    {
      "id": "relative-uuid",
      "full_name": "Ata",
      "jurt_type": "oz_jurt"
    }
  ],
  "relations": [
    {
      "id": "relation-uuid",
      "source_relative_id": "uuid-of-ata",
      "target_relative_id": "uuid-of-ana",
      "relation_type": "parent_of"
    }
  ]
}
```

## Cards

### GET /api/cards?user_id=1

Generates home cards dynamically from `relatives`.

Possible card types:

```text
contact_reminder
birthday
dua
```

Response:

```json
[
  {
    "type": "contact_reminder",
    "relative_id": "relative-uuid",
    "title": "Давно не общались",
    "message": "Ты давно не писал Ата. Начни с простого \"Қалайсың?\"",
    "action_text": "Связался"
  },
  {
    "type": "birthday",
    "relative_id": "relative-uuid",
    "title": "Скоро день рождения",
    "message": "У Aigerim день рождения через 3 дн.",
    "action_text": "Поздравить"
  },
  {
    "type": "dua",
    "relative_id": "relative-uuid",
    "title": "Еске алу",
    "message": "Апа еске алып, дұға етіңіз.",
    "action_text": "Дұға оқу"
  }
]
```

## Common Errors

Missing or invalid required field:

```json
{
  "statusCode": 400,
  "statusMessage": "user_id must be a positive integer"
}
```

Not found:

```json
{
  "statusCode": 404,
  "statusMessage": "Relative not found"
}
```

Server/Supabase error:

```json
{
  "statusCode": 500,
  "statusMessage": "Failed to create relative: ..."
}
```

## Quick Test Order

1. `GET /api/health`
2. `POST /api/auth/telegram`
3. `POST /api/relatives`
4. `GET /api/relatives?user_id=1`
5. `GET /api/relatives/grouped?user_id=1`
6. `POST /api/relative-relations`
7. `GET /api/tree?user_id=1`
8. `GET /api/cards?user_id=1`
9. `GET /api/home?user_id=1`
10. `POST /api/relatives/:id/mark-contacted`