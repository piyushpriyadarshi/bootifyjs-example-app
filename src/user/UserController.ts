import { Controller, Get } from 'bootifyjs/core'
import { Loggable, Logger } from 'bootifyjs/logging'
import { UserRepository } from './user.repository'
import { Autowired } from 'bootifyjs'

@Controller('/users')
@Loggable()
export class UserController {
  private logger!: Logger

  @Autowired(UserRepository)
  private userRepo!: UserRepository

  @Get('/')
  async sayHello() {
    this.logger.info('Hello from controller')
    const users = await this.userRepo.findAll()
    return { users }
  }
}
