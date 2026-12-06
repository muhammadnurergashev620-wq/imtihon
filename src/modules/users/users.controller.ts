import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger';
import { ApiStandardErrors } from '../../common/decorators/api-errors.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { ApiPaginatedResponse } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/types/auth-user';
import { P } from '../access-control/permission-catalog';
import {
  CreateStudentDto,
  CreateTeacherDto,
  CreateUserDto,
  PhoneNumberDto,
  PhoneNumberInputDto,
  StudentDto,
  StudentQueryDto,
  TeacherDto,
  TeacherQueryDto,
  UpdateStudentDto,
  UpdateTeacherDto,
  UpdateUserDto,
  UserDetailDto,
  UserDto,
  UserQueryDto,
} from './dto/user.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiStandardErrors()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Patch('me')
  @ApiOperation({ summary: 'Update own profile' })
  @ApiOkResponse({ type: UserDetailDto })
  updateMe(@CurrentUser() user: AuthUser, @Body() dto: UpdateUserDto) {
    return this.users.update(user, user.id, dto);
  }

  @Get()
  @RequirePermissions(P.usersRead)
  @ApiPaginatedResponse(UserDto)
  list(@Query() query: UserQueryDto) {
    return this.users.list(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a user (own profile, or any with users:read)' })
  @ApiOkResponse({ type: UserDetailDto })
  get(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.users.get(user, id);
  }

  @Post()
  @RequirePermissions(P.usersCreate)
  @ApiCreatedResponse({ type: UserDetailDto })
  create(@Body() dto: CreateUserDto) {
    return this.users.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a user (own profile, or any with users:update)' })
  @ApiOkResponse({ type: UserDetailDto })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
  ) {
    return this.users.update(user, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.usersDelete)
  @ApiNoContentResponse()
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.users.delete(user, id);
  }

  // ───────────── Phone numbers ─────────────

  @Get(':userId/phone-numbers')
  @ApiOperation({ summary: 'List phone numbers (own, or any with users:read)' })
  @ApiOkResponse({ type: [PhoneNumberDto] })
  listPhones(@CurrentUser() user: AuthUser, @Param('userId', ParseIntPipe) userId: number) {
    return this.users.listPhones(user, userId);
  }

  @Post(':userId/phone-numbers')
  @ApiOperation({ summary: 'Add a phone number (own, or any with users:update)' })
  @ApiCreatedResponse({ type: PhoneNumberDto })
  addPhone(
    @CurrentUser() user: AuthUser,
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: PhoneNumberInputDto,
  ) {
    return this.users.addPhone(user, userId, dto);
  }

  @Patch(':userId/phone-numbers/:id')
  @ApiOkResponse({ type: PhoneNumberDto })
  updatePhone(
    @CurrentUser() user: AuthUser,
    @Param('userId', ParseIntPipe) userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: PhoneNumberInputDto,
  ) {
    return this.users.updatePhone(user, userId, id, dto);
  }

  @Delete(':userId/phone-numbers/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  deletePhone(
    @CurrentUser() user: AuthUser,
    @Param('userId', ParseIntPipe) userId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.users.deletePhone(user, userId, id);
  }
}

class StudentWithUserDto extends StudentDto {
  @ApiProperty({ type: UserDto }) user!: UserDto;
}

@ApiTags('Students')
@ApiStandardErrors()
@Controller('students')
export class StudentsController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @RequirePermissions(P.studentsRead)
  @ApiPaginatedResponse(StudentWithUserDto)
  list(@Query() query: StudentQueryDto) {
    return this.users.listStudents(query);
  }

  @Get(':userId')
  @RequirePermissions(P.studentsRead)
  @ApiOkResponse({ type: StudentWithUserDto })
  get(@Param('userId', ParseIntPipe) userId: number) {
    return this.users.getStudent(userId);
  }

  @Post()
  @RequirePermissions(P.studentsCreate)
  @ApiCreatedResponse({ type: StudentWithUserDto })
  create(@Body() dto: CreateStudentDto) {
    return this.users.createStudent(dto);
  }

  @Patch(':userId')
  @RequirePermissions(P.studentsUpdate)
  @ApiOkResponse({ type: StudentWithUserDto })
  update(@Param('userId', ParseIntPipe) userId: number, @Body() dto: UpdateStudentDto) {
    return this.users.updateStudent(userId, dto);
  }

  @Delete(':userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.studentsDelete)
  @ApiNoContentResponse()
  remove(@Param('userId', ParseIntPipe) userId: number) {
    return this.users.deleteStudent(userId);
  }
}

class TeacherWithUserDto extends TeacherDto {
  @ApiProperty({ type: UserDto }) user!: UserDto;
}

@ApiTags('Teachers')
@ApiStandardErrors()
@Controller('teachers')
export class TeachersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @RequirePermissions(P.teachersRead)
  @ApiPaginatedResponse(TeacherWithUserDto)
  list(@Query() query: TeacherQueryDto) {
    return this.users.listTeachers(query);
  }

  @Get(':userId')
  @RequirePermissions(P.teachersRead)
  @ApiOkResponse({ type: TeacherWithUserDto })
  get(@Param('userId', ParseIntPipe) userId: number) {
    return this.users.getTeacher(userId);
  }

  @Post()
  @RequirePermissions(P.teachersCreate)
  @ApiCreatedResponse({ type: TeacherWithUserDto })
  create(@Body() dto: CreateTeacherDto) {
    return this.users.createTeacher(dto);
  }

  @Patch(':userId')
  @RequirePermissions(P.teachersUpdate)
  @ApiOkResponse({ type: TeacherWithUserDto })
  update(@Param('userId', ParseIntPipe) userId: number, @Body() dto: UpdateTeacherDto) {
    return this.users.updateTeacher(userId, dto);
  }

  @Delete(':userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(P.teachersDelete)
  @ApiNoContentResponse()
  remove(@Param('userId', ParseIntPipe) userId: number) {
    return this.users.deleteTeacher(userId);
  }
}
