import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand
} from "@aws-sdk/lib-dynamodb";

export function createDynamoStore(tableName = process.env.TABLE_NAME) {
  const client = DynamoDBDocumentClient.from(new DynamoDBClient({}));

  return {
    async get(pk, sk) {
      const result = await client.send(new GetCommand({
        TableName: tableName,
        Key: { PK: pk, SK: sk }
      }));
      return result.Item || null;
    },
    async put(item) {
      await client.send(new PutCommand({
        TableName: tableName,
        Item: item
      }));
      return item;
    },
    async delete(pk, sk) {
      await client.send(new DeleteCommand({
        TableName: tableName,
        Key: { PK: pk, SK: sk }
      }));
    },
    async queryPrefix(pk, skPrefix) {
      const result = await client.send(new QueryCommand({
        TableName: tableName,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
        ExpressionAttributeValues: {
          ":pk": pk,
          ":sk": skPrefix
        }
      }));
      return result.Items || [];
    }
  };
}
