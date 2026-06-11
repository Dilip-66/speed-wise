SpendWise — local development notes

Dev tunnel (ngrok/localtunnel)
- Install ngrok from https://ngrok.com and sign up for a free account if you want stable tunnels.
- Start your Flask app locally (default port 5000):

```powershell
# from project root
python app.py
```

- In a separate terminal, run ngrok:

```powershell
ngrok http 5000
```

- ngrok will print a public URL (https://...). Use that URL on other machines to access your local dev server.

Alternative: use `npx localtunnel --port 5000` if you prefer LocalTunnel.

Notes
- I added backend endpoints for date-range aggregation and income management.
- To initialize CSV files, run the app; the helper will create missing files including `data/incomes.csv`.
