import {
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
} from "typeorm"
import { User } from "./User.entity"

@Entity("studio_asset")
export class StudioAsset {
    @PrimaryGeneratedColumn()
    id: number

    @ManyToOne(() => User, { onDelete: "CASCADE" })
    @JoinColumn({ name: "owner_id" })
    owner: User

    @Column({ name: "owner_id" })
    owner_id: number

    @Column({ type: "varchar", length: 255 })
    filename: string

    @Column({ type: "varchar", length: 500 })
    storage_key: string

    @Column({ type: "varchar", length: 1000 })
    url: string

    @Column({ type: "varchar", length: 120 })
    mime_type: string

    @Column({ type: "int" })
    file_size: number

    @CreateDateColumn({ name: "created_at", type: "timestamp" })
    created_at: Date
}
