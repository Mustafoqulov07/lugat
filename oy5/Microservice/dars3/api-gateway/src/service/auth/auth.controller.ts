import { Body, Controller, Inject, Post } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { SignInDto } from "./dto/sign-in.dto";
import { successRes } from "../../helper/success-response";
import { firstValueFrom } from "rxjs";

@Controller('auth')
export class AuthController {
    constructor(
        @Inject('AUTH_SERVICE') private readonly authClient: ClientProxy
    ) {}

    @Post('signin')
    async signIn(@Body() signInDto: SignInDto){
        return successRes(
            await firstValueFrom(this.authClient.send({ cmd: 'signIn'}, signInDto)),201
        )
    }
}