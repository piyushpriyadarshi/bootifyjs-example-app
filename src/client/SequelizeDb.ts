//import { Dialect, Sequelize } from "sequelize";
import { Sequelize, Op, QueryTypes, Dialect } from 'sequelize'
import pg from 'pg'
import { Component } from 'bootifyjs'

@Component()
class SequelizeDb {
  private instance: Sequelize
  //
  public Op = Op
  public QueryTypes = QueryTypes
  //
  constructor() {
    console.log(process.env.DB_NAME)

    this.instance = new Sequelize(
      process.env.DB_NAME!,
      process.env.DB_USER!,
      process.env.DB_PASS!,
      {
        host: process.env.DB_HOST,
        dialect: (process.env.DB_DIALECT as Dialect) || 'postgres',
        port: parseInt(process.env.DB_PORT!),
        dialectModule: pg,
        pool: {
          max: parseInt(process.env.DB_MAX_CONNECTION!),
          min: parseInt(process.env.DB_MIN_CONNECTION!),
          idle: parseInt(process.env.DB_IDLE_DURATION!),
        },
        logging: (msg) => console.log(msg),
      }
    )
    console.log('[SEQUELIZE] Database instance created inside SequelizeDb')
  }
  getInstance(): Sequelize {
    return this.instance
  }
}
export default SequelizeDb
