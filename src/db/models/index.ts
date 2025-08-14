import { Sequelize } from 'sequelize'
import User from './User'
import Role from './Role'

export const initModels = (sequelize: Sequelize) => {
  const models = {
    User: User.initModel(sequelize),
    Role: Role.initModel(sequelize),
  }
  for (const modelName in models) {
    if (Object.prototype.hasOwnProperty.call(models, modelName)) {
      console.log(`Initializing model: ${modelName}`) // Add this line
    }
  }
  Object.values(models)
    //@ts-ignore
    .filter((model) => typeof model.associate === 'function')
    //@ts-ignore
    .forEach((model) => model.associate(models))
  return models
}
