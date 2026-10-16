import { Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from '../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { hash } from 'bcrypt';

@Injectable()
export class UserService {
  constructor(private readonly db: PrismaService) { }

  async create(createUserDto: CreateUserDto) {
    const existsUsername = await this.db.user.findUnique({ where: { username: createUserDto.username } })
    if (existsUsername) {
      throw new RpcException({
        statusCode: 409, message: 'Username already exists'
      })
    }
    const existsPhone = await this.db.user.findUnique({ where: { phone: createUserDto.phone } })
    if (existsPhone) {
      throw new RpcException({
        statusCode: 409, message: 'Phone already exists'
      })
    }

    const hashedPass = await hash(createUserDto.password, 6)
    const user = await this.db.user.create({
      data: { ...createUserDto, password: hashedPass },
      omit: { password: true }
    })

    return {
      id: user.id,
      username: user.username,
      phone: user.phone,
      role: user.role
    }
  }

  async findAll() {
    return this.db.user.findMany({
      select: {
        id: true,
        username: true,
        phone: true,
        role: true
      }
    })
  }

  async findOne(id: number) {
    const user = await this.db.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        phone: true,
        role: true
      }
    })

    if (!user) {
      throw new RpcException({
        statusCode: 404, message: 'User not found'
      });
    }
    return user
  }

  // async update(id: number, updateUserDto: UpdateUserDto) {
  //   await this.findOne(id)

  //   const user = await this.db.user.update({ where: { id }, data: updateUserDto })
  //   return {
  //     id: user.id,
  //     username: user.username,
  //     phone: user.phone,
  //     role: user.role
  //   }
  // }

  // async remove(id: number) {
  //   await this.findOne(id);
  //   await this.db.user.delete({where: {id}});
  //   return { isDelete: true}
  // }
  async update(id: number, updateUserDto: UpdateUserDto) {
    await this.findOne(id);

    const user = await this.db.user.update({
      where: { id },
      data: updateUserDto,
      select: {
        id: true,
        username: true,
        phone: true,
        role: true,
      },
    });

    return user;
  }

  async remove(id: number) {
    await this.findOne(id);

    await this.db.user.delete({
      where: { id },
    });

    return { isDelete: true };
  }

}
