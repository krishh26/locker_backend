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

export enum StudioTemplateStatus {
    Draft = "draft",
    Published = "published",
    Archived = "archived",
}

@Entity("studio_template")
export class StudioTemplate {
    @PrimaryGeneratedColumn()
    id: number

    @Column({ type: "varchar", length: 200 })
    name: string

    @Column({ type: "text", nullable: true })
    description: string | null

    @Column({ type: "varchar", length: 100, default: "General" })
    category: string

    @Column({ type: "jsonb", default: () => "'[]'" })
    tags: string[]

    @Column({ type: "varchar", length: 1000, nullable: true })
    thumbnail_url: string | null

    @Column({ type: "varchar", length: 1000, nullable: true })
    cover_url: string | null

    @Column({ type: "int" })
    width: number

    @Column({ type: "int" })
    height: number

    @Column({ type: "int", default: 1 })
    schema_version: number

    @Column({ type: "jsonb" })
    document: object

    @Column({ type: "varchar", length: 20, default: StudioTemplateStatus.Draft })
    status: StudioTemplateStatus

    @Column({ type: "int", default: 1 })
    revision: number

    @ManyToOne(() => User, { onDelete: "SET NULL", nullable: true })
    @JoinColumn({ name: "creator_id" })
    creator: User | null

    @Column({ name: "creator_id", nullable: true })
    creator_id: number | null

    @CreateDateColumn({ name: "created_at", type: "timestamp" })
    created_at: Date

    @UpdateDateColumn({ name: "updated_at", type: "timestamp" })
    updated_at: Date
}
