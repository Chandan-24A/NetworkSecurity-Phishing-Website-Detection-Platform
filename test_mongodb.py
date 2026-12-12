from pymongo import MongoClient
uri = "mongodb+srv://goatwizard09_db_user:<password>@networksecurity.xxlzik7.mongodb.net/"
client = MongoClient(uri)
try:
    client.admin.command("ping")
    print("Connected successfully")
    client.close()

except Exception as e:
    raise Exception(
        "The following error occurred: ", e)