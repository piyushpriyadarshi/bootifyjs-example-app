import { Sequelize, DataTypes, Model } from 'sequelize'
class Role extends Model {
  static initModel(sequelize: Sequelize): typeof Role {
    Role.init(
      {
        id: {
          type: DataTypes.INTEGER,
          allowNull: false,
          primaryKey: true,
        },
        name: DataTypes.STRING,
        description: DataTypes.STRING,
      },
      {
        sequelize,
        timestamps: true,
        tableName: 'role',
      }
    )
    return Role
  }
  static associate(models: any) {
    this.belongsToMany(models.User, {
      through: 'user_role',
      foreignKey: 'roleId',
    })
  }
}

export default Role
