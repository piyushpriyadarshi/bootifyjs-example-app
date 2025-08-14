import { Repository } from 'bootifyjs'
import { AppRepository } from '../db/app.repository'
import User from '../db/models/User'

@Repository()
export class UserRepository extends AppRepository<User> {
  constructor() {
    super(User, {
      cacheTTL: 3600, // 1 hour cache
      defaultFields: ['id', 'email', 'name'],
      enableCaching: false,
    })
  }

  // Custom methods with automatic caching
  //   async findByEmail(email: string): Promise<User | null> {
  //     return this.findOne({ where: { email } })
  //   }

  //   async findActiveUsers(): Promise<User[]> {
  //     return this.findAll({ where: { isActive: true } })
  //   }

  
}
