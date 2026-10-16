import {
  IsEnum,
  IsNotEmpty,
  IsPhoneNumber,
  IsString,
  IsStrongPassword,
} from 'class-validator';
import { Roles } from '../../../enum';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  username!: string;

  @IsPhoneNumber('UZ')
  phone!: string;

  @IsStrongPassword()
  password!: string;

  @IsEnum(Roles)
  role!: string;
}
