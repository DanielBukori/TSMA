# Ku-deploy TSMA frontend na backend kwenye Vercel

TSMA ina miradi miwili ndani ya repository moja:

- Frontend: Vite/React kwenye `tsma-frontend`
- Backend: Django kwenye `tsma-backend`

Unda Vercel project mbili zinazotumia GitHub repository hii, kila moja ikiwa na
**Root Directory** yake. Frontend tayari ina `vercel.json` ya React Router.
Vercel hutambua Django kupitia `manage.py` na `WSGI_APPLICATION`, kwa hiyo
backend haihitaji `vercel.json` au adapter maalum.

## Kabla ya kuanza

Andaa:

1. Database ya PostgreSQL inayoweza kufikiwa kutoka Vercel, kwa mfano Neon au
   Supabase. **Usitumie `db.sqlite3`** kwa production; filesystem ya Vercel si
   hifadhi ya kudumu.
2. Cloudinary account na `CLOUDINARY_URL`. Hii inahitajika ili picha na
   machapisho yaliyopakiwa zihifadhiwe nje ya filesystem ya muda ya Vercel.
3. Vercel account iliyounganishwa na GitHub.

## 1. Tengeneza backend project

Kutoka Vercel Dashboard, chagua **Add New → Project**, import repository ya
TSMA, kisha weka **Root Directory** kuwa `tsma-backend`. Acha framework
auto-detection iwashwe; Vercel itatambua Django.

Kabla ya deploy, ongeza environment variables hizi kwenye **Settings →
Environment Variables** za backend project. Weka angalau kwenye Production;
ongeza Preview pia kama unataka preview deployments zitumie database.

| Variable | Thamani |
|---|---|
| `DJANGO_SECRET_KEY` | Secret mpya, ndefu na ya kipekee |
| `DJANGO_DEBUG` | `False` |
| `DJANGO_ALLOWED_HOSTS` | Backend hostname tu, bila `https://`, mfano `tsma-api.vercel.app` |
| `DATABASE_URL` | PostgreSQL connection string ya production |
| `CLOUDINARY_URL` | Connection string ya Cloudinary |
| `FRONTEND_URL` | Frontend origin kamili, mfano `https://tsma.vercel.app` |
| `CORS_ALLOWED_ORIGINS` | Frontend origin kamili, bila slash ya mwisho |
| `CSRF_TRUSTED_ORIGINS` | Frontend origin kamili, ikiwa na `https://` |
| `SECURITY_ADMIN_SECRET_KEY` | Secret nyingine tofauti na `DJANGO_SECRET_KEY` |

Tengeneza secrets kwenye PowerShell kwa command hii (endesha mara mbili ili
upate secrets mbili tofauti):

```powershell
python -c "import secrets; print(secrets.token_urlsafe(50))"
```

Ikiwa una origins zaidi ya moja, `CORS_ALLOWED_ORIGINS` na
`CSRF_TRUSTED_ORIGINS` hukubali orodha iliyotenganishwa kwa koma. Usitume
secrets kwenye GitHub au kwenye chat.

Kama PostgreSQL provider amekupa connection string ya connection pooler,
weka `DB_POOLER=True`; vinginevyo tumia `False` au acha variable hiyo.

## 2. Tengeneza frontend project

Import repository hiyo hiyo kama Vercel project nyingine, lakini weka **Root
Directory** kuwa `tsma-frontend`. Ongeza environment variable:

| Variable | Thamani |
|---|---|
| `VITE_API_BASE_URL` | Backend URL pamoja na `/api`, mfano `https://tsma-api.vercel.app/api` |

Deploy frontend. Kama URL yake halisi ni tofauti na uliyoweka kwenye backend,
sasisha `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, na `CSRF_TRUSTED_ORIGINS` kwenye
backend project, kisha redeploy backend.

## 3. Tengeneza schema ya database

Vercel haitendeshi Django migrations yenyewe. Baada ya backend project
kuunganishwa na Vercel, fungua PowerShell kwenye repository na endesha:

```powershell
Set-Location .\tsma-backend
npx vercel env pull .env.vercel-production --environment production --project tsma-api
python -m pip install -r requirements.txt

$env:TSMA_ENV_FILE = (Resolve-Path .env.vercel-production).Path
$pythonScript = @'
import os
import environ
environ.Env.read_env(os.environ["TSMA_ENV_FILE"], overwrite=True)
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "tsma_backend.settings")
import django
django.setup()
from django.contrib.auth import get_user_model
from django.core.management import call_command
call_command("migrate")
if not get_user_model().objects.filter(is_superuser=True).exists():
    call_command("createsuperuser")
'@
python -c $pythonScript
Remove-Item Env:TSMA_ENV_FILE
Remove-Item .env.vercel-production
```

Script husoma production variables kabla ya Django kusoma `.env` ya ndani,
ili migrations ziende kwenye database sahihi. `.env.vercel-production`
imepuuzwa na Git; ifute baada ya matumizi na usiweke GitHub.

Baada ya toleo linalobadilisha QR za conference, toa upya risiti za walio tayari
wamethibitishiwa mara moja kwa kuongeza `call_command("regenerate_conference_receipts")`
baada ya `call_command("migrate")` ndani ya script hiyo. Unaweza kulenga mkutano
mmoja kwa `call_command("regenerate_conference_receipts", conference_slug="<slug>")`.

## 4. Jaribu deployment

- Fungua frontend URL na uhakikishe maudhui yanapakia.
- Jaribu `https://BACKEND-HOST/api/news/` na `https://BACKEND-HOST/admin/`.
- Ingia Django Admin kwa superuser uliyotengeneza.
- Jaribu upload ya picha na uthibitishe kuwa URL yake ni ya Cloudinary.
- Thibitisha CORS kwa kujaribu frontend kufanya ombi la API.

Baada ya kubadilisha frontend/backend environment variables kwenye Dashboard,
redeploy project husika ili mabadiliko yaanze kutumika. Kwa malipo, weka pia
webhook URL ya gateway kwenye dashboard yake, ikielekeza kwenye backend domain
yako, kwa mfano `https://BACKEND-HOST/api/payments/webhook/selcom/`.

> **Data iliyopo:** `db.sqlite3` na faili zilizo kwenye `media/` hazihamishwi
> kwa deployment hii. Kama zina data ya production unayotaka kuhifadhi,
> ihamishe kwenda PostgreSQL na Cloudinary kabla ya kutumia tovuti live.
