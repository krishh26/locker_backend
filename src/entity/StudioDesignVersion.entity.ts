import {
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
} from "typeorm"
import { StudioDesign } from "./StudioDesign.entity"

@Entity("studio_design_version")
export class StudioDesignVersion {
    @PrimaryGeneratedColumn()
    id: number

    @ManyToOne(() => StudioDesign, { onDelete: "CASCADE" })
    @JoinColumn({ name: "design_id" })
    design: StudioDesign

    @Column({ name: "design_id" })
    design_id: number

    @Column({ type: "int" })
    revision: number

    @Column({ type: "varchar", length: 200 })
    name: string

    @Column({ type: "jsonb" })
    document: object

    @CreateDateColumn({ name: "created_at", type: "timestamp" })
    created_at: Date
}
