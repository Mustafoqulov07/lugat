import { Roles } from "../../enum";


export class CreateUserDto {
    username!: string;
    phone!: string;
    password!: string;
    role!: Roles;
}
