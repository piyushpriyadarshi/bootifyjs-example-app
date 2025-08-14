import { Sequelize } from 'sequelize'
import { initModels } from './models'
import { container } from 'bootifyjs'
import SequelizeDb from '../client/SequelizeDb'

export const bootstrapSequelizeDatabase = async () => {
  const sequelizeDb = container.resolve<SequelizeDb>(SequelizeDb)
  const sequelize = sequelizeDb.getInstance()
  try {
    await sequelize.authenticate()
    console.log('Connection has been established successfully.')
    console.log('Attaching models to Sequelize instance')
    const models = await initModels(sequelize)
  } catch (error) {
    console.error('Unable to connect to the database:', error)
    throw error
  }
}

// export function generateModelMap(model) {
//   console.log('Associations for model: ' + model.name)
//   console.log(Object.keys(model.associations))

//   for (let assoc of Object.keys(model.associations)) {
//     console.log(assoc)
//     for (let accessor of Object.keys(model.associations[assoc].accessors)) {
//       console.log(model.name + '.' + model.associations[assoc].accessors[accessor] + '()')
//     }
//   }
// }
