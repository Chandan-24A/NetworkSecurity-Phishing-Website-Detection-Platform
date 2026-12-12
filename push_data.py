import os
import sys
import json

from dotenv import load_dotenv
load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URI")

import certifi

ca = certifi.where()

import pandas as pd
import numpy as np
import pymongo
from networksecurity.exception.exception import NetworkSecurityExcepption
from networksecurity.logging.logger import logging

class NetworkDataExtract():
    def __init__(self):
        try:
            pass
        except Exception as e:
            raise NetworkSecurityExcepption(e,sys)

    def csv_to_json_convertor(self,filepath):
        logging.info("Convertion of s=csv data to json format")
        try:
            data = pd.read_csv(filepath)
            data.reset_index(drop=True,inplace=True)
            records=list(json.loads(data.T.to_json()).values())
            return records
        except Exception as e:
            raise NetworkSecurityExcepption(e,sys)

    def insert_data_mongodb(self,database,collection,records):
        logging.info("Insertion of data to mongodb started")
        try:
            self.database = database
            self.collection = collection
            self.records = records

            self.mongo_client = pymongo.MongoClient(MONGODB_URL,tlsCAFile=ca)
            self.database = self.mongo_client[self.database]
            self.collection = self.database[self.collection]
            self.collection.insert_many(self.records)
            logging.info("Data Successfully inserted")
            return(len(self.records))
        
        except Exception as e:
            raise NetworkSecurityExcepption(e,sys)



if __name__ == "__main__":
    FILE_PATH = "Network_Data/phisingData.csv"
    DATABASE = "NetworkDatabase"
    COLLECTION= "NetworkSecurityCollection"

    networkobj = NetworkDataExtract()
    records = networkobj.csv_to_json_convertor(filepath=FILE_PATH)
    print(records)
    no_of_records = networkobj.insert_data_mongodb(database=DATABASE,collection=COLLECTION,records=records)
    print(no_of_records)