import { Sequelize, DataTypes, Model } from 'sequelize'

class User extends Model {
  declare id: string
  declare name: string
  declare email: string
  declare phoneNumber: string
  declare password: string
  declare orgId: string
  declare invitedBy: string
  declare disabled: boolean
  static initModel(sequelize: Sequelize): typeof User {
    User.init(
      {
        id: {
          type: DataTypes.UUID,
          allowNull: false,
          primaryKey: true,
          defaultValue: Sequelize.literal('gen_random_uuid()'),
        },
        name: DataTypes.STRING,
        email: {
          type: DataTypes.STRING,
          allowNull: false,
          unique: true,
        },
        phoneNumber: {
          type: DataTypes.STRING,
        },
        password: {
          type: DataTypes.STRING,
        },
        orgId: {
          type: DataTypes.UUID,
        },
        inviteId: {
          type: DataTypes.UUID,
        },
        invitedBy: {
          type: DataTypes.STRING,
        },
        disabled: {
          type: DataTypes.BOOLEAN,
          defaultValue: false,
        },
      },
      {
        sequelize,
        timestamps: true,
        tableName: 'user',
      }
    )
    return User
  }
  static associate(models: any) {
    User.belongsToMany(models.Role, {
      through: 'user_role',
      foreignKey: 'userId',
    })
    // this.hasMany(models.Org, {
    //   foreignKey: 'ownerId',
    // })
  }
}
export default User
