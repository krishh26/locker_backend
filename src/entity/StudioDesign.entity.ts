import {
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm"
import { User } from "./User.entity"

@Entity("studio_design")
export class StudioDesign {
    @PrimaryGeneratedColumn()
    id: number

    @Column({ type: "varchar", length: 200 })
    name: string

    @ManyToOne(() => User, { onDelete: "CASCADE" })
    @JoinColumn({ name: "owner_id" })
    owner: User

    @Column({ name: "owner_id" })
    owner_id: number

    @Column({ type: "int", default: 1 })
    schema_version: number

    @Column({ type: "jsonb" })
    document: object

    @Column({ type: "int", default: 1 })
    revision: number

    @CreateDateColumn({ name: "created_at", type: "timestamp" })
    created_at: Date

    @UpdateDateColumn({ name: "updated_at", type: "timestamp" })
    updated_at: Date
}
