# CampusCloud — Cloud-Based Student Management System

A portfolio-ready classroom project for a Cloud Computing internship. The student directory, dashboard, search, filters, CRUD, CSV export and cloud diagnostics are already implemented. Students focus on deployment using AWS EC2, Vercel, Render and MongoDB Atlas.

![CampusCloud dashboard with fictional sample data](docs/dashboard-preview.png)

## What is included?

- Responsive dashboard with calculated enrollment and department statistics.
- Student directory with search, department/status filters, add, edit, delete and CSV export.
- A sample preview, clearly labelled, using fictional records in memory. Changes reset on reload.
- Live mode: a Flask REST API and MongoDB Atlas database, protected by a shared demo token.
- Cloud connection diagnostics for the Flask health endpoint and authenticated MongoDB ping.
- Separate EC2/Nginx static website page for demonstrating virtual machine hosting.

This is a classroom demo, **not a production student records system**. Do not use real student data. The shared demo token is not a full identity/role management system. The API returns up to 500 records; dashboard counts and CSV exports reflect the returned records.

## Folder structure

```
CampusCloud/
├── frontend/
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   └── config.js
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   └── tests/test_app.py
├── ec2_demo/index.html
├── .gitignore
└── README.md
```

## Step 1 — Preview the UI

Extract the ZIP. In your terminal:

```bash
cd CampusCloud/frontend
python -m http.server 8000
```

Open http://localhost:8000. You can use the sample preview immediately; no cloud account or dependencies are needed. Do not present sample data as a verified cloud deployment.

## Step 2 — GitHub

Upload the CampusCloud folder contents into your GitHub repository. Keep frontend and backend as separate directories at the repository root. Never commit database passwords, connection strings, private tokens, .env files or .pem keys.

## Step 3 — MongoDB Atlas

1. Create a trainer-approved cluster.
2. Create a database user with readWrite access scoped to the cloud_students database.
3. Obtain the Drivers connection string (replace the password placeholder correctly, URL-encoding special characters).
4. After the Render web service is created, add its outbound IP CIDR ranges to the Atlas project IP access list. Do not permit 0.0.0.0/0.
5. The students collection and a unique index on roll_number are created when the application first connects. Start with a clean classroom database or resolve duplicate roll numbers before using an existing one.

## Step 4 — Render backend

Create a Python web service from your GitHub repository.

| Setting | Value |
| --- | --- |
| Root Directory | backend |
| Build Command | pip install -r requirements.txt |
| Start Command | gunicorn --bind 0.0.0.0:$PORT app:app |
| Health Check Path | /health |

Add these environment variables in Render:

| Variable | Value |
| --- | --- |
| MONGODB_URI | Atlas connection string, secret |
| DB_NAME | cloud_students |
| DEMO_TOKEN | Strong random token, at least 20 characters |
| FRONTEND_ORIGIN | Exact Vercel HTTPS origin; configure after step 5 |

Generate a token privately with: `python -c "import secrets; print(secrets.token_urlsafe(24))"`.

Deploy, then check your service's HTTPS URL followed by /health. This verifies the API process, not database access. Obtain the service outbound IP ranges from its dashboard and allow them in Atlas as described above.

## Step 5 — Vercel frontend

1. Edit frontend/config.js and replace the placeholder with your Render HTTPS URL (no /api suffix). Commit and push.
2. Import the GitHub repo into Vercel. Set root directory to frontend, framework Other, no build command, output directory . if necessary. Deploy.
3. Set FRONTEND_ORIGIN on Render to the exact Vercel HTTPS origin, no trailing slash or path. Redeploy if necessary.

## Step 6 — Cloud verification

1. Open the Vercel URL. Select Connect cloud and enter the private demo token manually. The app will fetch records from Atlas through Render; the token is held only in memory.
2. Add a fictional student, search, edit and refresh the record. Check it in Atlas under cloud_students / students.
3. Test CSV export and delete a test record.
4. Navigate to Cloud connection and run checks; confirm the API health and authenticated database ping succeed. Try an incorrect token to verify rejection.
5. Use the separate ec2_demo/index.html page on your existing Nginx server. Do not serve the database app or token over unencrypted EC2 HTTP.
6. Capture screenshots without secret credentials and submit deployment URLs, architecture and report as instructed in the project PDF.

Check actual platform costs and trainer-approved account limits before deploying. After review, remove only your own unused resources.

## Local backend tests

```bash
cd backend
python -m pip install -r requirements.txt
python -m unittest discover -s tests
```

Three backend tests use a simulated MongoDB collection to verify authorization, CORS, CRUD and input validation. Desktop/mobile browser smoke checks passed for sample CRUD, search, CSV export and unconfigured connection feedback. A simulated API also passed the frontend connect, add-record, diagnostic and disconnect checks. Live Render/Vercel/Atlas deployment must be tested by the student. Frontend sample changes are not saved to Atlas.

## Resume example (use only after successful deployment)

**CampusCloud — Cloud-Based Student Management System** | Python, Flask, MongoDB Atlas, Vercel, Render, AWS EC2, Nginx, GitHub

- Configured and deployed a separated frontend and REST API across Vercel and Render, integrating MongoDB Atlas for persistent records.
- Configured environment variables, origin restrictions and database network access, and verified API health, database connectivity and CRUD operations.
- Hosted an independent static website on AWS EC2 using Linux, SSH and Nginx.

The starter source code is supplied for the internship; describe your own deployment, configuration, testing and any enhancements honestly.

## Further reading

- https://vercel.com/docs/builds
- https://render.com/docs/deploy-flask
- https://render.com/docs/outbound-ip-addresses
- https://www.mongodb.com/docs/atlas/connect-to-database-deployment/
