import { Injectable } from '@nestjs/common';
import { SignInDto } from './dto/sign-in.dto';
import { PrismaService } from '../prisma/prisma.service';
import { compare } from 'bcrypt';
import { RpcException } from '@nestjs/microservices';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private readonly db: PrismaService,
    private readonly jwt: JwtService
  ) { }

  async siginIn(signInDto: SignInDto) {
    const { username, password } = signInDto;
    const user : any = await this.db.user.findUnique({where: {username}})
    const isMatchPass = await compare(password, user?.password || '');
    if (!isMatchPass) {
      throw new RpcException({ statusCode: 400, message: 'Username or password invalid' })
    }
    const payload = { id: user.id, role: user.role }
    const token = await this.jwt.signAsync(payload, { secret: 'judamaxfiykalit', expiresIn: '15m' })
    return token
  }
}
